CREATE TYPE "public"."galeria_status" AS ENUM('public', 'private');--> statement-breakpoint
CREATE TABLE "galeria" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"owner" text NOT NULL,
	"description" text,
	"imageUrl" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"order" integer NOT NULL,
	"status" "galeria_status" DEFAULT 'private' NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
