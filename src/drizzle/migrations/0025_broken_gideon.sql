CREATE TYPE "public"."grimorio_status" AS ENUM('public', 'private');--> statement-breakpoint
CREATE TABLE "grimorio" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"content" text,
	"order" integer NOT NULL,
	"status" "grimorio_status" DEFAULT 'private' NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "grimorio_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"url" text NOT NULL,
	"caption" text,
	"order" integer NOT NULL,
	"grimorioId" uuid NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "grimorio_images" ADD CONSTRAINT "grimorio_images_grimorioId_grimorio_id_fk" FOREIGN KEY ("grimorioId") REFERENCES "public"."grimorio"("id") ON DELETE cascade ON UPDATE no action;