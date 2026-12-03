/**
 * Campaigns (landing pages like /landing/engagement-giveaway). ADR 0008 §3.
 * The shape is `Campaign` from @oscarolg/db.
 *
 * Today the pages read the JSON fixtures in src/content/campaigns. Once the giveaway campaign is
 * in the database, swap `getCampaign` to:
 *   import { getCampaign as dbGetCampaign, getDb } from "@oscarolg/db";
 *   return dbGetCampaign(getDb(), slug, locale);
 */
import {
  type Campaign,
  type CampaignCopy,
  type CampaignFieldConfig,
  type CoreLeadField,
  type Locale,
  type Localized,
  type PhotoRef,
  pick,
} from "@oscarolg/db";
import engagementGiveaway from "@/content/campaigns/engagement-giveaway.json";

export type { Campaign, CampaignCopy, CoreLeadField };

export type CampaignField = Campaign["fields"][number];

/** A campaign stored with both languages, as in the DB row. */
type CampaignRecord = {
  slug: string;
  type: string;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
  copy: Localized<CampaignCopy>;
  images: { hero: PhotoRef | null; gallery: PhotoRef[] };
  coreFields: CoreLeadField[];
  requiredCoreFields: CoreLeadField[];
  fields: CampaignFieldConfig[];
  whatsappTemplate: Localized;
};

const records = [engagementGiveaway as unknown as CampaignRecord];

function resolve(r: CampaignRecord, locale: Locale): Campaign {
  return {
    slug: r.slug,
    type: r.type,
    active: r.active,
    startsAt: r.startsAt,
    endsAt: r.endsAt,
    copy: pick(r.copy, locale),
    images: r.images,
    coreFields: r.coreFields,
    required: r.requiredCoreFields,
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

/** Active campaign by slug, or null (the page then 404s). */
export async function getCampaign(slug: string, locale: Locale): Promise<Campaign | null> {
  const record = records.find((r) => r.slug === slug && r.active);
  return record ? resolve(record, locale) : null;
}

export async function getCampaignSlugs(): Promise<string[]> {
  return records.filter((r) => r.active).map((r) => r.slug);
}
