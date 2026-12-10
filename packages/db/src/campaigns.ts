import { asc, eq } from "drizzle-orm";
import type { Db } from "./client";
import {
  type CampaignCopy,
  type CampaignFieldKind,
  type CampaignRow,
  type CoreLeadField,
  type Localized,
  type NewCampaign,
  type PhotoRef,
  campaigns,
} from "./schema";

export type Locale = "es" | "en";

/** What a public page needs to render a campaign in one language (ADR 0008 §3). */
export type Campaign = {
  slug: string;
  type: string;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
  copy: CampaignCopy;
  images: { hero: PhotoRef | null; gallery: PhotoRef[] };
  fields: { id: string; kind: CampaignFieldKind; label: string; required: boolean; options?: string[] }[];
  coreFields: CoreLeadField[];
  required: CoreLeadField[];
  whatsappTemplate: string;
};

/** English if present, otherwise Spanish (Spanish is always filled in). */
export function pick<T>(value: Localized<T>, locale: Locale): T {
  return locale === "en" && value.en !== undefined ? value.en : value.es;
}

/** Turns a stored row (both languages) into the one-language shape the site renders. */
export function toCampaign(row: CampaignRow, locale: Locale): Campaign {
  return {
    slug: row.slug,
    type: row.type,
    active: row.active,
    startsAt: row.startsAt?.toISOString() ?? null,
    endsAt: row.endsAt?.toISOString() ?? null,
    copy: pick(row.copy, locale),
    images: row.images,
    fields: row.fields.map((f) => ({
      id: f.id,
      kind: f.kind,
      label: pick(f.label, locale),
      required: f.required,
      ...(f.options ? { options: pick(f.options, locale) } : {}),
    })),
    coreFields: row.coreFields,
    required: row.requiredCoreFields,
    whatsappTemplate: pick(row.whatsappTemplate, locale),
  };
}

/** Is the campaign accepting entries right now? */
export function isCampaignOpen(row: Pick<CampaignRow, "active" | "startsAt" | "endsAt">, now = new Date()): boolean {
  if (!row.active) return false;
  if (row.startsAt && row.startsAt > now) return false;
  if (row.endsAt && row.endsAt <= now) return false;
  return true;
}

export async function getCampaignRow(db: Db, slug: string): Promise<CampaignRow | null> {
  const [row] = await db.select().from(campaigns).where(eq(campaigns.slug, slug)).limit(1);
  return row ?? null;
}

/** For public pages. Returns inactive campaigns too, so the page can say "this dynamic has ended". */
export async function getCampaign(db: Db, slug: string, locale: Locale): Promise<Campaign | null> {
  const row = await getCampaignRow(db, slug);
  return row ? toCampaign(row, locale) : null;
}

export async function getCampaignById(db: Db, id: string): Promise<CampaignRow | null> {
  const [row] = await db.select().from(campaigns).where(eq(campaigns.id, id)).limit(1);
  return row ?? null;
}

export async function listCampaigns(db: Db): Promise<CampaignRow[]> {
  return db.select().from(campaigns).orderBy(asc(campaigns.slug));
}

export async function createCampaign(db: Db, values: NewCampaign): Promise<CampaignRow> {
  const [row] = await db.insert(campaigns).values(values).returning();
  if (!row) throw new Error("Insert returned no row");
  return row;
}

export async function setCampaignActive(db: Db, id: string, active: boolean): Promise<void> {
  await db.update(campaigns).set({ active }).where(eq(campaigns.id, id));
}

export async function setCampaignImages(db: Db, slug: string, images: CampaignRow["images"]): Promise<void> {
  await db.update(campaigns).set({ images }).where(eq(campaigns.slug, slug));
}

/** Ad spend for a campaign in MXN (null = not entered yet). Typed in by Oscar from Ads Manager. */
export async function setCampaignAdSpend(db: Db, id: string, adSpendMxn: number | null): Promise<void> {
  await db.update(campaigns).set({ adSpendMxn }).where(eq(campaigns.id, id));
}
