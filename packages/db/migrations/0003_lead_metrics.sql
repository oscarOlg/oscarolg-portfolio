-- ADR 0011 (Oscar, 2026-12-10): leads are anonymous metrics. Drop every personal / free-text column
-- and add the short code the couple's WhatsApp message carries. No real leads exist yet.
ALTER TABLE "leads" DROP COLUMN "name";--> statement-breakpoint
ALTER TABLE "leads" DROP COLUMN "partner_name";--> statement-breakpoint
ALTER TABLE "leads" DROP COLUMN "phone";--> statement-breakpoint
ALTER TABLE "leads" DROP COLUMN "phone_raw";--> statement-breakpoint
ALTER TABLE "leads" DROP COLUMN "wedding_date";--> statement-breakpoint
ALTER TABLE "leads" DROP COLUMN "wedding_date_precision";--> statement-breakpoint
ALTER TABLE "leads" DROP COLUMN "venue";--> statement-breakpoint
ALTER TABLE "leads" DROP COLUMN "message";--> statement-breakpoint
ALTER TABLE "leads" DROP COLUMN "lost_note";--> statement-breakpoint
ALTER TABLE "leads" DROP COLUMN "notes";--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "code" text;--> statement-breakpoint
-- Any existing (test) rows get a code from their id, so the column can be NOT NULL + unique.
UPDATE "leads" SET "code" = upper(substr(md5("id"::text), 1, 6)) WHERE "code" IS NULL;--> statement-breakpoint
ALTER TABLE "leads" ALTER COLUMN "code" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_code_unique" UNIQUE("code");--> statement-breakpoint
-- Bookings back to Meta (ADR 0011 option a): when each event was sent, so it goes out once.
ALTER TABLE "leads" ADD COLUMN "capi_schedule_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "capi_purchase_sent_at" timestamp with time zone;
