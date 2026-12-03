/**
 * Campaigns (landing pages like /landing/engagement-giveaway). ADR 0008 §3.
 * Today: JSON fixtures in src/content/campaigns. Session 3 replaces the body of these functions
 * with `getCampaign` from packages/db; pages and components don't change.
 */
import type { Locale } from "@/i18n/routing";
import type { Photo } from "./photos";
import engagementGiveaway from "@/content/campaigns/engagement-giveaway.json";

export const CORE_FIELDS = ["name", "partnerName", "phone", "weddingDate", "venue", "message"] as const;
export type CoreField = (typeof CORE_FIELDS)[number];

export type CampaignField = {
  id: string;
  kind: "text" | "textarea" | "date" | "month" | "tel" | "select";
  label: string;
  required: boolean;
  options?: string[];
};

export type CampaignCopy = {
  metaTitle: string;
  metaDescription: string;
  eyebrow?: string;
  title: string;
  intro: string;
  prize?: string;
  cta: string;
  stepsTitle: string;
  steps: string[];
  formTitle: string;
  formIntro: string;
  aboutTitle: string;
  about: string[];
  rules?: string;
};

export type Campaign = {
  slug: string;
  type: string;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
  copy: CampaignCopy;
  images: { hero: Photo; gallery: Photo[] };
  /** Core fields the form shows, in order. `name` is always shown and required. */
  coreFields: CoreField[];
  /** Core fields this campaign makes required (besides `name`). */
  required: CoreField[];
  fields: CampaignField[];
  whatsappTemplate: string;
};

type Localized<T> = { es: T; en: T };
type CampaignRecord = Omit<Campaign, "copy" | "fields" | "whatsappTemplate" | "coreFields" | "required"> & {
  copy: Localized<CampaignCopy>;
  coreFields: string[];
  required: string[];
  fields: (Omit<CampaignField, "label" | "options" | "kind"> & {
    kind: string;
    label: Localized<string>;
    options?: Localized<string[]>;
  })[];
  whatsappTemplate: Localized<string>;
};

const records: CampaignRecord[] = [engagementGiveaway as CampaignRecord];

const isCoreField = (f: string): f is CoreField => (CORE_FIELDS as readonly string[]).includes(f);

function resolve(record: CampaignRecord, locale: Locale): Campaign {
  return {
    ...record,
    copy: record.copy[locale],
    coreFields: record.coreFields.filter(isCoreField),
    required: record.required.filter(isCoreField),
    fields: record.fields.map((f) => ({
      ...f,
      kind: f.kind as CampaignField["kind"],
      label: f.label[locale],
      options: f.options?.[locale],
    })),
    whatsappTemplate: record.whatsappTemplate[locale],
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
