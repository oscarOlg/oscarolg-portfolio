-- Resultados (docs/marketing/results-dashboard.md): Oscar's WhatsApp funnel statuses, status history,
-- lost reason, booked package + value, ad spend per campaign. Hand-edited from drizzle-kit's output so
-- existing leads keep their status (old English names are mapped to the new ones).
CREATE TYPE "public"."lost_reason" AS ENUM('sin_respuesta', 'ya_tenian_fotografo', 'presupuesto', 'fecha_ocupada', 'boda_lejana', 'solo_querian_sesion', 'eligieron_foto_video', 'otro');--> statement-breakpoint
ALTER TABLE "leads" ALTER COLUMN "status" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "leads" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
UPDATE "leads" SET "status" = CASE "status"
  WHEN 'new' THEN 'nuevo'
  WHEN 'session_offered' THEN 'sesion_agendada'
  WHEN 'session_done' THEN 'sesion_hecha'
  WHEN 'booked' THEN 'apartado'
  WHEN 'lost' THEN 'perdido'
  ELSE "status" END;--> statement-breakpoint
DROP TYPE "public"."lead_status";--> statement-breakpoint
CREATE TYPE "public"."lead_status" AS ENUM('nuevo', 'felicitado', 'llamada_agendada', 'sesion_agendada', 'sesion_hecha', 'fotos_entregadas', 'apartado', 'perdido', 'no_seleccionado');--> statement-breakpoint
ALTER TABLE "leads" ALTER COLUMN "status" SET DATA TYPE "public"."lead_status" USING "status"::"public"."lead_status";--> statement-breakpoint
ALTER TABLE "leads" ALTER COLUMN "status" SET DEFAULT 'nuevo'::"public"."lead_status";--> statement-breakpoint
CREATE TABLE "lead_status_changes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lead_id" uuid NOT NULL,
	"status" "lead_status" NOT NULL,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "ad_spend_mxn" integer;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "replied" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "lost_reason" "lost_reason";--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "lost_note" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "booked_package_id" uuid;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "booked_value_mxn" integer;--> statement-breakpoint
ALTER TABLE "lead_status_changes" ADD CONSTRAINT "lead_status_changes_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lead_status_changes_lead_idx" ON "lead_status_changes" USING btree ("lead_id","changed_at");--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_booked_package_id_packages_id_fk" FOREIGN KEY ("booked_package_id") REFERENCES "public"."packages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
-- History starts with what we know: each existing lead entered as "nuevo", plus its current status.
INSERT INTO "lead_status_changes" ("lead_id", "status", "changed_at") SELECT "id", 'nuevo', "created_at" FROM "leads";--> statement-breakpoint
INSERT INTO "lead_status_changes" ("lead_id", "status", "changed_at") SELECT "id", "status", "status_changed_at" FROM "leads" WHERE "status" <> 'nuevo';
