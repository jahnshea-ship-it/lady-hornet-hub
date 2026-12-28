import type { Config, Context } from '@netlify/functions';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { announcements, drills, events, photos, reels, settings } from '../../db/schema.js';
import { isCoach, refuseUnlessCoach } from '../../server/auth.js';
import { deleteMediaByUrl } from '../../server/media.js';

class InvalidInput extends Error {}

type Input = Record<string, unknown>;

function text(input: Input, field: string, max = 200, fallback?: string): string {
  const raw = input[field];
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (value.length > max) throw new InvalidInput(`The ${field} is too long.`);
  if (value) return value;
  if (fallback === undefined) throw new InvalidInput(`The ${field} is missing.`);
  return fallback;
}

function list(input: Input, field: string): string[] {
  const raw = input[field];
  if (!Array.isArray(raw) || raw.length > 50 || raw.some((v) => typeof v !== 'string' || v.length > 1000)) {
    throw new InvalidInput(`The ${field} are not valid.`);
  }
  return raw;
}

/** Accepts a file uploaded to this site or a normal web link. */
function link(input: Input, field: string, fallback?: string): string {
  const value = text(input, field, 2000, fallback);
  if (value && !/^\/api\/media\/[0-9a-f-]{36}$/.test(value) && !/^https?:\/\//i.test(value)) {
    throw new InvalidInput('That link is not valid. It should start with https://');
  }
  return value;
}

function day(input: Input, field: string): string {
  const value = text(input, field, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new InvalidInput(`The ${field} is not valid.`);
  return value;
}

const newId = () => crypto.randomUUID();

async function create(collection: string, input: Input) {
  switch (collection) {
    case 'reels':
      return db.insert(reels).values({
        id: newId(),
        skillId: text(input, 'skillId', 60),
        title: text(input, 'title'),
        duration: text(input, 'duration', 20, '0:45'),
        author: text(input, 'author', 80),
        role: text(input, 'role', 20),
        videoUrl: link(input, 'videoUrl', ''),
        accent: text(input, 'accent'),
        description: text(input, 'description', 5000),
        cues: list(input, 'cues'),
      }).returning();
    case 'drills':
      return db.insert(drills).values({
        id: newId(),
        skillId: text(input, 'skillId', 60),
        title: text(input, 'title'),
        difficulty: text(input, 'difficulty', 20),
        equipment: text(input, 'equipment', 500),
        audience: text(input, 'audience', 20),
        steps: list(input, 'steps'),
        cues: text(input, 'cues', 2000),
      }).returning();
    case 'events':
      return db.insert(events).values({
        id: newId(),
        title: text(input, 'title'),
        type: text(input, 'type', 40),
        date: day(input, 'date'),
        time: text(input, 'time', 80, 'TBD'),
        location: text(input, 'location', 200, 'TBD'),
        notes: text(input, 'notes', 5000, ''),
      }).returning();
    case 'announcements':
      return db.insert(announcements).values({
        id: newId(),
        title: text(input, 'title'),
        tag: text(input, 'tag', 60),
        date: text(input, 'date', 80, 'Today'),
        body: text(input, 'body', 5000),
      }).returning();
    case 'photos':
      return db.insert(photos).values({
        id: newId(),
        src: link(input, 'src'),
        name: text(input, 'name', 200, 'Team photo'),
        author: text(input, 'author', 80),
      }).returning();
  }
}

async function remove(context: Context, collection: string, id: string) {
  switch (collection) {
    case 'reels': {
      const [row] = await db.delete(reels).where(eq(reels.id, id)).returning();
      if (row) await deleteMediaByUrl(context, row.videoUrl);
      return true;
    }
    case 'photos': {
      const [row] = await db.delete(photos).where(eq(photos.id, id)).returning();
      if (row) await deleteMediaByUrl(context, row.src);
      return true;
    }
    case 'drills':
      await db.delete(drills).where(eq(drills.id, id));
      return true;
    case 'events':
      await db.delete(events).where(eq(events.id, id));
      return true;
    case 'announcements':
      await db.delete(announcements).where(eq(announcements.id, id));
      return true;
  }
  return false;
}

async function saveBanner(context: Context, input: Input) {
  const value = link(input, 'bannerSrc', '');
  const [previous] = await db.select().from(settings).where(eq(settings.key, 'banner'));
  await db.insert(settings).values({ key: 'banner', value })
    .onConflictDoUpdate({ target: settings.key, set: { value } });
  if (previous && previous.value !== value) await deleteMediaByUrl(context, previous.value);
  return { bannerSrc: value };
}

async function readEverything(req: Request) {
  const [reelRows, drillRows, eventRows, announcementRows, photoRows, settingRows, canPost] = await Promise.all([
    db.select().from(reels).orderBy(desc(reels.createdAt), asc(reels.id)),
    db.select().from(drills).orderBy(desc(drills.createdAt), asc(drills.id)),
    db.select().from(events).orderBy(asc(events.date), asc(events.createdAt)),
    db.select().from(announcements).orderBy(desc(announcements.createdAt), asc(announcements.id)),
    db.select().from(photos).orderBy(desc(photos.createdAt), asc(photos.id)),
    db.select().from(settings),
    isCoach(req),
  ]);
  return {
    canPost,
    reels: reelRows,
    drills: drillRows,
    events: eventRows,
    announcements: announcementRows,
    photos: photoRows,
    bannerSrc: settingRows.find((s) => s.key === 'banner')?.value ?? '',
  };
}

export default async (req: Request, context: Context) => {
  const { collection, id } = context.params;
  const notFound = () => Response.json({ error: 'Not found.' }, { status: 404 });

  if (req.method === 'GET') {
    if (collection) return notFound();
    return Response.json(await readEverything(req), { headers: { 'Cache-Control': 'private, no-store' } });
  }

  const refused = await refuseUnlessCoach(req);
  if (refused) return refused;

  if (req.method === 'DELETE') {
    if (!collection || !id) return notFound();
    return (await remove(context, collection, id)) ? new Response(null, { status: 204 }) : notFound();
  }

  try {
    const input = await req.json().catch(() => null);
    if (!input || typeof input !== 'object') throw new InvalidInput('The request was not valid.');
    if (req.method === 'PUT' && collection === 'banner' && !id) {
      return Response.json(await saveBanner(context, input as Input));
    }
    if (req.method === 'POST' && collection && !id) {
      const rows = await create(collection, input as Input);
      return rows ? Response.json(rows[0], { status: 201 }) : notFound();
    }
    return notFound();
  } catch (error) {
    if (error instanceof InvalidInput) return Response.json({ error: error.message }, { status: 400 });
    throw error;
  }
};

export const config: Config = {
  path: ['/api/team', '/api/team/:collection', '/api/team/:collection/:id'],
  method: ['GET', 'POST', 'PUT', 'DELETE'],
};
