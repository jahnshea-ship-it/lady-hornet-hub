import type { Config, Context } from '@netlify/functions';
import { eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { media } from '../../db/schema.js';
import { refuseUnlessCoach } from '../../server/auth.js';
import { ownStore, PART_SIZE, partKey, readPart } from '../../server/media.js';

const MAX_SIZE = 200 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v', 'video/3gpp',
]);

const fail = (status: number, error: string) => Response.json({ error }, { status });

async function startUpload(req: Request) {
  const input = await req.json().catch(() => null);
  const contentType = input?.contentType;
  const size = input?.size;
  if (!ALLOWED_TYPES.has(contentType)) return fail(415, 'That file type is not supported.');
  if (!Number.isInteger(size) || size < 1) return fail(400, 'That file is empty.');
  if (size > MAX_SIZE) return fail(413, 'That file is too big. The limit is 200 MB.');
  const id = crypto.randomUUID();
  await db.insert(media).values({ id, contentType, size });
  return Response.json({ url: `/api/media/${id}`, partSize: PART_SIZE }, { status: 201 });
}

async function savePart(req: Request, context: Context, id: string, part: number) {
  const [row] = await db.select().from(media).where(eq(media.id, id));
  if (!row) return fail(404, 'Not found.');
  const start = part * PART_SIZE;
  if (!Number.isInteger(part) || part < 0 || start >= row.size) return fail(400, 'Not a valid part.');
  const body = await req.arrayBuffer();
  if (body.byteLength !== Math.min(PART_SIZE, row.size - start)) return fail(400, 'The upload was cut short.');
  await ownStore(context).set(partKey(id, part), body);
  return new Response(null, { status: 204 });
}

async function serve(req: Request, context: Context, id: string) {
  const [row] = await db.select().from(media).where(eq(media.id, id));
  if (!row) return fail(404, 'Not found.');

  const headers: Record<string, string> = {
    'Content-Type': row.contentType,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
  };

  // Video players ask for a range of bytes. Answer with at most one part; they then ask for the next.
  const range = req.headers.get('range')?.match(/^bytes=(\d*)-(\d*)$/);
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, row.size - Number(range[2]));
    const wantedEnd = range[1] && range[2] ? Number(range[2]) : row.size - 1;
    if (start >= row.size || wantedEnd < start) {
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${row.size}` } });
    }
    const part = Math.floor(start / PART_SIZE);
    const partStart = part * PART_SIZE;
    const end = Math.min(wantedEnd, row.size - 1, partStart + PART_SIZE - 1);
    const bytes = await readPart(context, id, part);
    if (!bytes) return fail(404, 'Not found.');
    return new Response(bytes.slice(start - partStart, end - partStart + 1), {
      status: 206,
      headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${row.size}` },
    });
  }

  const parts = Math.ceil(row.size / PART_SIZE);
  let next = 0;
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (next >= parts) return controller.close();
      const bytes = await readPart(context, id, next++);
      if (!bytes) return controller.error(new Error(`Missing part of ${id}`));
      controller.enqueue(new Uint8Array(bytes));
    },
  });
  return new Response(stream, { headers });
}

export default async (req: Request, context: Context) => {
  const { id, part } = context.params;
  if (req.method === 'GET') {
    return id && part === undefined ? serve(req, context, id) : fail(404, 'Not found.');
  }

  const refused = await refuseUnlessCoach(req);
  if (refused) return refused;
  if (req.method === 'POST' && !id) return startUpload(req);
  if (req.method === 'PUT' && id && part !== undefined) return savePart(req, context, id, Number(part));
  return fail(404, 'Not found.');
};

export const config: Config = {
  path: ['/api/media', '/api/media/:id', '/api/media/:id/:part'],
  method: ['GET', 'POST', 'PUT'],
};
