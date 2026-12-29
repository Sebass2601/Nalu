ALTER TABLE "announcements" ADD COLUMN "emailedAt" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "termsAcceptedAt" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "blogEmails" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "blogEmailsToken" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_blogEmailsToken_unique" UNIQUE("blogEmailsToken");--> statement-breakpoint
-- Decided on 2026-12-29: everyone who already has an account starts out subscribed to
-- the blog, and is not asked for the terms again (section 2 of /terminos: creating an
-- account was accepting them). Accounts created from here on are asked for both.
UPDATE "users" SET "blogEmails" = true, "termsAcceptedAt" = "createdAt";
