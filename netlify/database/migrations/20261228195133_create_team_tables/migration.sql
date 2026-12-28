CREATE TABLE "announcements" (
	"id" text PRIMARY KEY,
	"title" text NOT NULL,
	"tag" text NOT NULL,
	"date" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "drills" (
	"id" text PRIMARY KEY,
	"skill_id" text NOT NULL,
	"title" text NOT NULL,
	"difficulty" text NOT NULL,
	"equipment" text NOT NULL,
	"audience" text NOT NULL,
	"steps" jsonb DEFAULT '[]' NOT NULL,
	"cues" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" text PRIMARY KEY,
	"title" text NOT NULL,
	"type" text NOT NULL,
	"date" text NOT NULL,
	"time" text NOT NULL,
	"location" text NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media" (
	"id" text PRIMARY KEY,
	"content_type" text NOT NULL,
	"size" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "photos" (
	"id" text PRIMARY KEY,
	"src" text NOT NULL,
	"name" text NOT NULL,
	"author" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reels" (
	"id" text PRIMARY KEY,
	"skill_id" text NOT NULL,
	"title" text NOT NULL,
	"duration" text NOT NULL,
	"author" text NOT NULL,
	"role" text NOT NULL,
	"video_url" text DEFAULT '' NOT NULL,
	"accent" text NOT NULL,
	"description" text NOT NULL,
	"cues" jsonb DEFAULT '[]' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY,
	"value" text NOT NULL
);
