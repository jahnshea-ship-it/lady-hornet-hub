import { integer, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const reels = pgTable('reels', {
  id: text().primaryKey(),
  skillId: text('skill_id').notNull(),
  title: text().notNull(),
  duration: text().notNull(),
  author: text().notNull(),
  role: text().notNull(),
  videoUrl: text('video_url').notNull().default(''),
  accent: text().notNull(),
  description: text().notNull(),
  cues: jsonb().$type<string[]>().notNull().default([]),
  createdAt: createdAt(),
});

export const drills = pgTable('drills', {
  id: text().primaryKey(),
  skillId: text('skill_id').notNull(),
  title: text().notNull(),
  difficulty: text().notNull(),
  equipment: text().notNull(),
  audience: text().notNull(),
  steps: jsonb().$type<string[]>().notNull().default([]),
  cues: text().notNull(),
  createdAt: createdAt(),
});

export const events = pgTable('events', {
  id: text().primaryKey(),
  title: text().notNull(),
  type: text().notNull(),
  date: text().notNull(), // YYYY-MM-DD, as picked by the coach
  time: text().notNull(),
  location: text().notNull(),
  notes: text().notNull().default(''),
  createdAt: createdAt(),
});

export const announcements = pgTable('announcements', {
  id: text().primaryKey(),
  title: text().notNull(),
  tag: text().notNull(),
  date: text().notNull(), // free text, e.g. "Tomorrow • 9:00 AM"
  body: text().notNull(),
  createdAt: createdAt(),
});

export const photos = pgTable('photos', {
  id: text().primaryKey(),
  src: text().notNull(),
  name: text().notNull(),
  author: text().notNull(),
  createdAt: createdAt(),
});

// Team-wide settings, e.g. key "banner" holds the home page banner image URL.
export const settings = pgTable('settings', {
  key: text().primaryKey(),
  value: text().notNull(),
});

// Uploaded photos and videos. The bytes live in Netlify Blobs, split into parts.
export const media = pgTable('media', {
  id: text().primaryKey(),
  contentType: text('content_type').notNull(),
  size: integer().notNull(),
  createdAt: createdAt(),
});
