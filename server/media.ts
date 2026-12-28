import { getStore } from '@netlify/blobs';
import type { Context } from '@netlify/functions';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { media } from '../db/schema.js';

// Netlify Functions accept request bodies up to 6 MB, so files are uploaded and served in parts.
export const PART_SIZE = 4 * 1024 * 1024;

const LIVE_STORE = 'team-media';

const isLive = (context: Context) => context.deploy.context === 'production';

/** Previews write to their own store so testing there never touches the live site's files. */
export function ownStore(context: Context) {
  return getStore({ name: isLive(context) ? LIVE_STORE : `${LIVE_STORE}-preview`, consistency: 'strong' });
}

export const partKey = (id: string, part: number) => `${id}/${part}`;

export async function readPart(context: Context, id: string, part: number): Promise<ArrayBuffer | null> {
  const key = partKey(id, part);
  const own = await ownStore(context).get(key, { type: 'arrayBuffer' });
  if (own || isLive(context)) return own;
  // A preview's database starts as a copy of the live one, so it can refer to live files.
  return getStore({ name: LIVE_STORE, consistency: 'strong' }).get(key, { type: 'arrayBuffer' });
}

/** Deletes an uploaded file given the URL it was saved under. Ignores links to other sites. */
export async function deleteMediaByUrl(context: Context, url: string) {
  const id = url.match(/^\/api\/media\/([0-9a-f-]{36})$/)?.[1];
  if (!id) return;
  const [row] = await db.delete(media).where(eq(media.id, id)).returning();
  if (!row) return;
  const store = ownStore(context);
  const parts = Math.ceil(row.size / PART_SIZE);
  await Promise.all(Array.from({ length: parts }, (_, part) => store.delete(partKey(id, part))));
}
