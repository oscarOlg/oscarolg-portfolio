// Database schema (Drizzle). One file on purpose: the whole data model fits on one screen.
// After changing it, run `pnpm --filter @oscarolg/db db:generate` to write a new SQL migration.
import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  unique,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// Shared timestamp columns. `timestamptz` stores an exact moment; the UI formats it per time zone.
const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/** Text in both site languages. Spanish is required, English may be filled in later. */
export type Localized<T = string> = { es: T; en?: T };

/** A photo reference stored inside JSON (campaigns). Same fields as a `photos` row (ADR 0008). */
export type PhotoRef = {
  cloudinaryId: string;
  width: number;
  height: number;
  altEs: string;
  altEn: string;
};

// ---------------------------------------------------------------------------------------------
// Campaigns + leads: the giveaway funnel (top priority)
// ---------------------------------------------------------------------------------------------

/** Built-in form fields (same list as `CORE_FIELDS` in apps/photo). `name` is always shown and required. */
export const CORE_LEAD_FIELDS = ["name", "partnerName", "phone", "weddingDate", "venue", "message"] as const;
export type CoreLeadField = (typeof CORE_LEAD_FIELDS)[number];

export const CAMPAIGN_FIELD_KINDS = ["text", "textarea", "date", "month", "tel", "select"] as const;
export type CampaignFieldKind = (typeof CAMPAIGN_FIELD_KINDS)[number];

/** One extra question in a campaign form. Stored as JSON; answers land in `leads.answers[id]`. */
export type CampaignFieldConfig = {
  id: string;
  kind: CampaignFieldKind;
  label: Localized;
  required: boolean;
  options?: Localized<string[]>;
};

/** Landing-page text for one language. Shape owned by the photo site (session 2, ADR 0008). */
export type CampaignCopy = {
  metaTitle: string;
  /** Default: the intro. */
  metaDescription?: string;
  eyebrow?: string;
  title: string;
  intro: string;
  /** Short line under the intro, e.g. what they win. */
  prize?: string;
  /** Button text. Default comes from the site's messages ("Quiero participar"). */
  cta?: string;
  stepsTitle: string;
  steps: string[];
  formTitle: string;
  formIntro: string;
  aboutTitle: string;
  about: string[];
  rules?: string;
};

export const campaigns = pgTable("campaigns", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  // Free text instead of an enum: a new kind of dynamic must not need a migration.
  type: text("type").notNull(),
  active: boolean("active").notNull().default(false),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  copy: jsonb("copy").$type<Localized<CampaignCopy>>().notNull(),
  images: jsonb("images").$type<{ hero: PhotoRef | null; gallery: PhotoRef[] }>().notNull().default({ hero: null, gallery: [] }),
  fields: jsonb("fields").$type<CampaignFieldConfig[]>().notNull().default([]),
  /** Core fields the form shows, in order (a portrait mini-session hides weddingDate). */
  coreFields: text("core_fields").array().$type<CoreLeadField[]>().notNull().default(sql`'{}'::text[]`),
  requiredCoreFields: text("required_core_fields").array().$type<CoreLeadField[]>().notNull().default(sql`'{}'::text[]`),
  whatsappTemplate: jsonb("whatsapp_template").$type<Localized>().notNull(),
  /** What Oscar spent on ads for this campaign (MXN, from Ads Manager), typed in /admin/resultados. */
  adSpendMxn: integer("ad_spend_mxn"),
  ...timestamps,
});

/**
 * Where a lead is in the funnel. Same names as Oscar's WhatsApp labels (docs/marketing/results-dashboard.md).
 * The first 8 are the funnel in order (see `FUNNEL_STEPS`); `perdido` and `no_seleccionado` end it.
 */
export const LEAD_STATUSES = [
  "nuevo",
  "felicitado",
  "llamada_agendada",
  "sesion_agendada",
  "sesion_hecha",
  "fotos_entregadas",
  "apartado",
  "perdido",
  "no_seleccionado",
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];
export const leadStatus = pgEnum("lead_status", LEAD_STATUSES);

/** The funnel steps in order. A lead "reached" a step if it was ever at that step or a later one. */
export const FUNNEL_STEPS = [
  "nuevo",
  "felicitado",
  "llamada_agendada",
  "sesion_agendada",
  "sesion_hecha",
  "fotos_entregadas",
  "apartado",
] as const satisfies readonly LeadStatus[];
export type FunnelStep = (typeof FUNNEL_STEPS)[number];

/** Why a lead was lost (status `perdido`). */
export const LOST_REASONS = [
  "sin_respuesta",
  "ya_tenian_fotografo",
  "presupuesto",
  "fecha_ocupada",
  "boda_lejana",
  "solo_querian_sesion",
  "eligieron_foto_video",
  "otro",
] as const;
export type LostReason = (typeof LOST_REASONS)[number];
export const lostReason = pgEnum("lost_reason", LOST_REASONS);

/** Where a lead Oscar added by hand came from (`leads.source`, no campaign). Form leads use the campaign slug or "contact". */
export const MANUAL_LEAD_SOURCES = ["web_whatsapp", "instagram", "facebook", "referido", "otro"] as const;
export type ManualLeadSource = (typeof MANUAL_LEAD_SOURCES)[number];

export const leads = pgTable(
  "leads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Null for the general contact form. Kept if the campaign is deleted (set null) so numbers survive.
    campaignId: uuid("campaign_id").references(() => campaigns.id, { onDelete: "set null" }),
    /** "contact", the campaign slug at the time of the submission, or a `MANUAL_LEAD_SOURCES` value. */
    source: text("source").notNull(),
    locale: text("locale").notNull(),
    /**
     * Short code shown in the couple's WhatsApp message ("Código: #K7M2"). Oscar finds the lead by it in
     * /admin. Leads are anonymous metrics (ADR 0011): no names, phones, venues or stories are stored.
     */
    code: text("code").notNull().unique(),
    /** Answers to the campaign's multiple-choice questions only (never free text). */
    answers: jsonb("answers").$type<Record<string, string>>().notNull().default({}),
    status: leadStatus("status").notNull().default("nuevo"),
    statusChangedAt: timestamp("status_changed_at", { withTimezone: true }).notNull().defaultNow(),
    /** They answered after being congratulated, even if no call happened (counts as "replied"). */
    replied: boolean("replied").notNull().default(false),
    /** Set when status = perdido. */
    lostReason: lostReason("lost_reason"),
    /** Set when status = apartado: which package and for how much (MXN, whole pesos). */
    bookedPackageId: uuid("booked_package_id").references((): AnyPgColumn => packages.id, { onDelete: "set null" }),
    bookedValueMxn: integer("booked_value_mxn"),
    // Attribution: which ad / link brought them.
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmTerm: text("utm_term"),
    utmContent: text("utm_content"),
    fbclid: text("fbclid"),
    // Meta's own pseudonymous cookie ids (ADR 0011 option a): the only way to tell Meta which ads led
    // to a booking. Never the IP or user agent in clear.
    fbp: text("fbp"),
    fbc: text("fbc"),
    /** When the Conversions API "Schedule" (free session booked) / "Purchase" (booked) went out. Sent once. */
    capiScheduleSentAt: timestamp("capi_schedule_sent_at", { withTimezone: true }),
    capiPurchaseSentAt: timestamp("capi_purchase_sent_at", { withTimezone: true }),
    /** Browser-made UUID shared by Pixel + CAPI. Unique, so a double-tap on "Enviar" saves one lead. */
    eventId: uuid("event_id").notNull().unique(),
    /** SHA-256 of IP + secret salt. Only for rate limiting; the raw IP is never stored. */
    ipHash: text("ip_hash"),
    ...timestamps,
  },
  (t) => [
    index("leads_created_at_idx").on(t.createdAt),
    index("leads_status_idx").on(t.status),
    index("leads_campaign_idx").on(t.campaignId),
    index("leads_ip_hash_created_at_idx").on(t.ipHash, t.createdAt),
  ],
);

/**
 * Every status a lead has had, with when. Used for "reached this step" counts on /admin/resultados,
 * days-to-book, and later Conversions API events (Schedule/Purchase).
 */
export const leadStatusChanges = pgTable(
  "lead_status_changes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    leadId: uuid("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    status: leadStatus("status").notNull(),
    changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("lead_status_changes_lead_idx").on(t.leadId, t.changedAt)],
);

/** Generic "this key did something at this time" log, for rate limits (e.g. admin login attempts). */
export const rateLimitHits = pgTable(
  "rate_limit_hits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("rate_limit_hits_key_created_at_idx").on(t.key, t.createdAt)],
);

// ---------------------------------------------------------------------------------------------
// Portfolio content (managed in /admin)
// ---------------------------------------------------------------------------------------------

export const GALLERY_TYPES = ["wedding", "portrait", "collab"] as const;
export type GalleryType = (typeof GALLERY_TYPES)[number];
export const galleryType = pgEnum("gallery_type", GALLERY_TYPES);

export const galleries = pgTable("galleries", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  type: galleryType("type").notNull(),
  titleEs: text("title_es").notNull(),
  titleEn: text("title_en"),
  descriptionEs: text("description_es"),
  descriptionEn: text("description_en"),
  venue: text("venue"),
  date: date("date"),
  // Points at one of this gallery's photos. `AnyPgColumn` breaks the galleries ↔ photos type cycle.
  coverPhotoId: uuid("cover_photo_id").references((): AnyPgColumn => photos.id, { onDelete: "set null" }),
  published: boolean("published").notNull().default(false),
  position: integer("position").notNull().default(0),
  ...timestamps,
});

export const photos = pgTable(
  "photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    galleryId: uuid("gallery_id")
      .notNull()
      .references(() => galleries.id, { onDelete: "cascade" }),
    /** Cloudinary public_id, no extension (ADR 0008). */
    cloudinaryId: text("cloudinary_id").notNull().unique(),
    /** Size of the asset as stored in Cloudinary (after the 2560 px cap). */
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    altEs: text("alt_es").notNull().default(""),
    altEn: text("alt_en").notNull().default(""),
    position: integer("position").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("photos_gallery_position_idx").on(t.galleryId, t.position)],
);

/** Named places on the site where a hand-picked set of photos appears (ADR 0008). */
export const PHOTO_SLOTS = [
  "home-hero-mobile",
  "home-hero-desktop",
  "home-gallery",
  "home-approach",
  "portfolio",
  "weddings-hero-mobile",
  "weddings-hero-desktop",
  "weddings-strip",
] as const;
export type PhotoSlot = (typeof PHOTO_SLOTS)[number];

/**
 * Which photos appear in which slot, in which order. A separate table (not a column on photos)
 * because the order is per slot: the home gallery mixes photos from different galleries.
 */
export const photoPlacements = pgTable(
  "photo_placements",
  {
    photoId: uuid("photo_id")
      .notNull()
      .references(() => photos.id, { onDelete: "cascade" }),
    slot: text("slot").$type<PhotoSlot>().notNull(),
    position: integer("position").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.slot, t.photoId] }), index("photo_placements_slot_position_idx").on(t.slot, t.position)],
);

export const testimonials = pgTable("testimonials", {
  id: uuid("id").primaryKey().defaultRandom(),
  names: text("names").notNull(),
  textEs: text("text_es").notNull(),
  textEn: text("text_en"),
  galleryId: uuid("gallery_id").references(() => galleries.id, { onDelete: "set null" }),
  rating: smallint("rating"),
  published: boolean("published").notNull().default(false),
  position: integer("position").notNull().default(0),
  ...timestamps,
});

export const PACKAGE_KINDS = ["collection", "extra"] as const;
export type PackageKind = (typeof PACKAGE_KINDS)[number];

/** What a couple can book: collections (Esencial, Clásica…) and extras (hora extra, photobook…). */
export const packages = pgTable(
  "packages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** "wedding" today; "portrait" etc. later. */
    service: text("service").notNull(),
    kind: text("kind").$type<PackageKind>().notNull(),
    slug: text("slug").notNull(),
    nameEs: text("name_es").notNull(),
    nameEn: text("name_en"),
    /** Collections: one short line under the name. */
    taglineEs: text("tagline_es"),
    taglineEn: text("tagline_en"),
    /** Extras: one short line of explanation. */
    noteEs: text("note_es"),
    noteEn: text("note_en"),
    /** Hours of coverage (collections). */
    hours: smallint("hours"),
    /** Whole pesos. Null shows "Inversión a consultar". Real prices live only in the production DB. */
    priceMxn: integer("price_mxn"),
    /** The "La más elegida" card. */
    highlighted: boolean("highlighted").notNull().default(false),
    engagementIncluded: boolean("engagement_included").notNull().default(false),
    featuresEs: text("features_es").array().notNull().default(sql`'{}'::text[]`),
    featuresEn: text("features_en").array().notNull().default(sql`'{}'::text[]`),
    visible: boolean("visible").notNull().default(false),
    position: integer("position").notNull().default(0),
    ...timestamps,
  },
  (t) => [unique("packages_service_slug_unique").on(t.service, t.slug)],
);

// ---------------------------------------------------------------------------------------------
// Photo locations (/locaciones). Category names live in the site's JSON; the DB stores the id.
// ---------------------------------------------------------------------------------------------

export const LOCATION_COSTS = ["free", "paid_or_permit"] as const;
export type LocationCost = (typeof LOCATION_COSTS)[number];
export const BEST_TIMES = ["morning", "midday", "sunset", "any"] as const;
export type BestTime = (typeof BEST_TIMES)[number];

export const locations = pgTable(
  "locations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    /** Category id from apps/photo/src/content/locations.json (e.g. "naturaleza"). */
    category: text("category").notNull(),
    name: text("name").notNull(),
    mapsUrl: text("maps_url").notNull(),
    cost: text("cost").$type<LocationCost>(),
    bestTime: text("best_time").$type<BestTime>(),
    noteEs: text("note_es"),
    noteEn: text("note_en"),
    /** One of Oscar's uploaded photos. Deleting the photo just removes it here. */
    photoId: uuid("photo_id").references(() => photos.id, { onDelete: "set null" }),
    visible: boolean("visible").notNull().default(true),
    position: integer("position").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("locations_category_position_idx").on(t.category, t.position)],
);

export type CampaignRow = typeof campaigns.$inferSelect;
export type NewCampaign = typeof campaigns.$inferInsert;
export type Lead = typeof leads.$inferSelect;
export type NewLead = typeof leads.$inferInsert;
export type LeadStatusChange = typeof leadStatusChanges.$inferSelect;
export type Gallery = typeof galleries.$inferSelect;
export type Photo = typeof photos.$inferSelect;
export type Package = typeof packages.$inferSelect;
export type Location = typeof locations.$inferSelect;
export type NewLocation = typeof locations.$inferInsert;
export type NewPackage = typeof packages.$inferInsert;
