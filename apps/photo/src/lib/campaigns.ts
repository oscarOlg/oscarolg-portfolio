/**
 * Campaigns (landing pages like /landing/engagement-giveaway). ADR 0008 §3.
 *
 * Source of truth: the `campaigns` table (edited in /admin). The JSON files in
 * src/content/campaigns are the fallback when the database has no row for that slug or isn't
 * reachable (local dev without DATABASE_URL, CI builds, an outage), so the giveaway page and its
 * form keep working either way. `pnpm --filter photo db:seed` copies them into the DB.
 */
import {
  type Campaign,
  type CampaignFieldConfig,
  type CampaignRow,
  CORE_LEAD_FIELDS,
  DatabaseNotConfiguredError,
  type Locale,
  type NewCampaign,
  getCampaignRow,
  getDb,
  isCampaignOpen,
  listCampaigns,
  pick,
  toCampaign,
} from "@oscarolg/db";
import engagementGiveaway from "@/content/campaigns/engagement-giveaway.json";
import sesionConcepto from "@/content/campaigns/sesion-concepto.json";

export type { Campaign, CampaignCopy, CoreLeadField } from "@oscarolg/db";
export { CORE_LEAD_FIELDS };
export type CampaignField = Campaign["fields"][number];

/** A campaign stored with both languages: the JSON fixture shape, same as a DB row. */
export type CampaignRecord = Omit<NewCampaign, "id" | "startsAt" | "endsAt" | "createdAt" | "updatedAt"> & {
  startsAt: string | null;
  endsAt: string | null;
  fields: CampaignFieldConfig[];
};

export const FIXTURES: CampaignRecord[] = [engagementGiveaway, sesionConcepto] as unknown as CampaignRecord[];

function resolveFixture(r: CampaignRecord, locale: Locale): Campaign {
  return {
    slug: r.slug,
    type: r.type,
    active: r.active ?? false,
    startsAt: r.startsAt,
    endsAt: r.endsAt,
    copy: pick(r.copy, locale),
    images: r.images ?? { hero: null, gallery: [] },
    coreFields: noPhone(r.coreFields?.length ? r.coreFields : [...CORE_LEAD_FIELDS]),
    required: noPhone(r.requiredCoreFields ?? []),
    fields: r.fields.map((f) => ({
      id: f.id,
      kind: f.kind,
      label: pick(f.label, locale),
      required: f.required,
      ...(f.options ? { options: pick(f.options, locale) } : {}),
    })),
    whatsappTemplate: pick(r.whatsappTemplate, locale),
  };
}

/** Thrown by `getCampaignPage` when the database is configured but couldn't be read. */
export class CampaignReadError extends Error {
  name = "CampaignReadError";
}

/**
 * DB row for this slug, or null if there's none or no database is configured (local dev, CI builds).
 * A configured database that fails: null too (fixture fallback), unless `strict`, which throws instead.
 */
async function dbRow(slug: string, strict = false): Promise<CampaignRow | null> {
  try {
    return await getCampaignRow(getDb(), slug);
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) return null;
    console.error("[campaigns] database read failed", { name: (error as Error)?.name, strict });
    if (strict) throw new CampaignReadError("campaign read failed");
    return null;
  }
}

/**
 * The form has no phone field (ADR 0011: WhatsApp gives the number). Drop it from any campaign config,
 * including older DB rows, so a "required phone" can never block a submit with no field to fix.
 */
function noPhone<T extends string>(fields: readonly T[]): T[] {
  return fields.filter((f) => f !== "phone");
}

function withDefaults(c: Campaign): Campaign {
  return { ...c, coreFields: noPhone(c.coreFields.length ? c.coreFields : [...CORE_LEAD_FIELDS]), required: noPhone(c.required) };
}

/**
 * Campaign + its DB id, active or not. Used by the lead Server Action: an entry is accepted
 * (and saved) even if the campaign just ended, so no couple gets an error.
 * `campaignId` is null when the config came from a fixture.
 */
export async function resolveCampaign(
  slug: string,
  locale: Locale,
  { strict = false }: { strict?: boolean } = {},
): Promise<{ campaign: Campaign; campaignId: string | null } | null> {
  const row = await dbRow(slug, strict);
  if (row) return { campaign: withDefaults(toCampaign(row, locale)), campaignId: row.id };
  const fixture = FIXTURES.find((r) => r.slug === slug);
  return fixture ? { campaign: resolveFixture(fixture, locale), campaignId: null } : null;
}

/** On, and inside its start/end dates if it has them. */
export function campaignIsOpen(c: Pick<Campaign, "active" | "startsAt" | "endsAt">, now = new Date()): boolean {
  return isCampaignOpen(
    { active: c.active, startsAt: c.startsAt ? new Date(c.startsAt) : null, endsAt: c.endsAt ? new Date(c.endsAt) : null },
    now,
  );
}

/**
 * For the landing page: the campaign even when it's switched off or past its end date, plus whether it's open.
 * Null only for a slug that never existed. Ads may keep pointing at an old campaign
 * (/landing/engagement-giveaway above all), so a closed campaign shows a "closed" page, never a 404.
 */
export async function getCampaignPage(slug: string, locale: Locale): Promise<{ campaign: Campaign; open: boolean } | null> {
  // Strict: if the database fails during a page refresh, throw so the cached page (with the real
  // on/off state) keeps being served, instead of rebuilding from a fixture that says "active".
  const found = await resolveCampaign(slug, locale, { strict: true });
  return found ? { campaign: found.campaign, open: campaignIsOpen(found.campaign) } : null;
}

/** Active campaign by slug, or null (home and other pages then hide it). */
export async function getCampaign(slug: string, locale: Locale): Promise<Campaign | null> {
  const found = await resolveCampaign(slug, locale);
  return found && campaignIsOpen(found.campaign) ? found.campaign : null;
}

/** Slugs of open campaigns (on, within their dates), from the DB plus fixtures not yet in the DB. */
export async function getCampaignSlugs(): Promise<string[]> {
  let rows: CampaignRow[] = [];
  try {
    rows = await listCampaigns(getDb());
  } catch {
    // No DB: fixtures only.
  }
  const inDb = new Set(rows.map((r) => r.slug));
  return [
    ...rows.filter((r) => isCampaignOpen(r)).map((r) => r.slug),
    ...FIXTURES.filter((r) => campaignIsOpen({ active: r.active ?? false, startsAt: r.startsAt, endsAt: r.endsAt }) && !inDb.has(r.slug)).map((r) => r.slug),
  ];
}
