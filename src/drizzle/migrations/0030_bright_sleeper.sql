CREATE TABLE "announcement_old_slugs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"announcementId" uuid NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "announcement_old_slugs_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "blog_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "blog_categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "announcements" ADD COLUMN "slug" text DEFAULT gen_random_uuid()::text NOT NULL;--> statement-breakpoint
ALTER TABLE "announcements" ADD COLUMN "seoTitle" text;--> statement-breakpoint
ALTER TABLE "announcements" ADD COLUMN "metaDescription" text;--> statement-breakpoint
ALTER TABLE "announcements" ADD COLUMN "author" text DEFAULT 'Nalu Escuela Holística' NOT NULL;--> statement-breakpoint
ALTER TABLE "announcements" ADD COLUMN "publishedAt" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "announcements" ADD COLUMN "categoryId" uuid;--> statement-breakpoint
ALTER TABLE "announcement_old_slugs" ADD CONSTRAINT "announcement_old_slugs_announcementId_announcements_id_fk" FOREIGN KEY ("announcementId") REFERENCES "public"."announcements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_categoryId_blog_categories_id_fk" FOREIGN KEY ("categoryId") REFERENCES "public"."blog_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
-- Existing articles get a readable address made from their name: accents
-- dropped, lowercase, words joined by hyphens; repeats get -2, -3...
WITH base AS (
	SELECT "id", "createdAt",
		coalesce(nullif(trim(both '-' from left(regexp_replace(lower(translate("name",
			'ÁÀÄÂÉÈËÊÍÌÏÎÓÒÖÔÚÙÜÛÑÇáàäâéèëêíìïîóòöôúùüûñç',
			'AAAAEEEEIIIIOOOOUUUUNCaaaaeeeeiiiioooouuuunc')), '[^a-z0-9]+', '-', 'g'), 80)), ''), 'articulo') AS "base"
	FROM "announcements"
), numbered AS (
	SELECT "id", "base", row_number() OVER (PARTITION BY "base" ORDER BY "createdAt", "id") AS "n"
	FROM base
)
UPDATE "announcements" a
SET "slug" = CASE WHEN numbered."n" = 1 THEN numbered."base" ELSE numbered."base" || '-' || numbered."n" END
FROM numbered
WHERE a."id" = numbered."id";--> statement-breakpoint
-- What is already public counts as published on the day it was written.
UPDATE "announcements" SET "publishedAt" = "createdAt" WHERE "status" = 'public';--> statement-breakpoint
INSERT INTO "blog_categories" ("name", "slug") VALUES
	('Tarot', 'tarot'),
	('Numerología', 'numerologia'),
	('Runas', 'runas'),
	('Magia Natural', 'magia-natural')
ON CONFLICT ("slug") DO NOTHING;--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_slug_unique" UNIQUE("slug");
