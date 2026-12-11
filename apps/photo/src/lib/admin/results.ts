// /admin/resultados: funnel numbers per campaign (and per source for leads Oscar added by hand).
// Spec: docs/marketing/results-dashboard.md (session 4). Pure functions, so they're easy to test and
// shared by the page, the CSV export and the read-only API.
import {
  FUNNEL_STEPS,
  LOST_REASONS,
  MANUAL_LEAD_SOURCES,
  type FunnelStep,
  type LeadForResults,
  type LeadStatus,
  type LostReason,
} from "@oscarolg/db";

export type ResultsCampaign = { id: string; slug: string; adSpendMxn: number | null };

export type ResultsRow = {
  key: string;
  label: string;
  kind: "campaign" | "source" | "total";
  /** Only campaigns have ad spend. */
  adSpendMxn: number | null;
  entries: number;
  winners: number;
  replied: number;
  calls: number;
  sessions: number;
  booked: number;
  lost: number;
  /** booked / entries, 0–1. Null with no entries. */
  bookedRate: number | null;
  costPerEntryMxn: number | null;
  costPerBookingMxn: number | null;
  bookedValueMxn: number;
  /** Share of those who answered "¿Les gustaría que yo fotografiara su boda?" (`wantsOscar`) with "Sí…", 0–1. */
  wantsOscarYesRate: number | null;
  /** Per multiple-choice question and option: how many entered and how many booked. */
  answers: Record<string, Record<string, { entries: number; booked: number }>>;
  topLostReason: LostReason | null;
};

export const SOURCE_LABELS: Record<string, string> = {
  contact: "Formulario de contacto",
  web_whatsapp: "WhatsApp (desde la web)",
  instagram: "Instagram",
  facebook: "Facebook",
  referido: "Recomendación",
  otro: "Otro",
};

export const LOST_REASON_LABELS: Record<LostReason, string> = {
  sin_respuesta: "No respondieron",
  ya_tenian_fotografo: "Ya tenían fotógrafo",
  presupuesto: "Presupuesto",
  fecha_ocupada: "Fecha ocupada",
  boda_lejana: "Boda muy lejana",
  solo_querian_sesion: "Solo querían la sesión",
  eligieron_foto_video: "Eligieron foto + video",
  otro: "Otro",
};

/** Furthest funnel step a lead ever reached (index in FUNNEL_STEPS). */
export function reachedStep(statuses: readonly LeadStatus[]): number {
  let best = 0;
  for (const s of statuses) {
    const i = FUNNEL_STEPS.indexOf(s as FunnelStep);
    if (i > best) best = i;
  }
  return best;
}

const STEP = Object.fromEntries(FUNNEL_STEPS.map((s, i) => [s, i])) as Record<FunnelStep, number>;
/** The giveaway question "would you like me to photograph your wedding?" (session 2, 2026-12-10). */
export const WANTS_OSCAR_FIELD = "wantsOscar";
// No \b here: JavaScript doesn't treat "í" as a letter, so /sí\b/ wouldn't match "Sí, nos encantaría".
const isYes = (answer: string) => /^(s[ií]|yes)(?![a-z])/i.test(answer.trim());

function summarize(key: string, label: string, kind: ResultsRow["kind"], adSpendMxn: number | null, leads: readonly LeadForResults[]): ResultsRow {
  let winners = 0, replied = 0, calls = 0, sessions = 0, booked = 0, lost = 0, bookedValueMxn = 0;
  let wantsAnswers = 0, wantsYes = 0;
  const answers: ResultsRow["answers"] = {};
  const lostReasons = new Map<LostReason, number>();
  for (const lead of leads) {
    const step = reachedStep(lead.statuses);
    if (step >= STEP.felicitado) winners++;
    if (lead.replied || step >= STEP.llamada_agendada) replied++;
    if (step >= STEP.llamada_agendada) calls++;
    if (step >= STEP.sesion_hecha) sessions++;
    if (step >= STEP.apartado) {
      booked++;
      bookedValueMxn += lead.bookedValueMxn ?? 0;
    }
    if (lead.status === "perdido") {
      lost++;
      if (lead.lostReason) lostReasons.set(lead.lostReason, (lostReasons.get(lead.lostReason) ?? 0) + 1);
    }
    const wants = lead.answers[WANTS_OSCAR_FIELD];
    if (wants) {
      wantsAnswers++;
      if (isYes(wants)) wantsYes++;
    }
    for (const [field, option] of Object.entries(lead.answers)) {
      const byOption = (answers[field] ??= {});
      const counts = (byOption[option] ??= { entries: 0, booked: 0 });
      counts.entries++;
      if (step >= STEP.apartado) counts.booked++;
    }
  }
  const entries = leads.length;
  // Most common reason; ties go to the one listed first in LOST_REASONS.
  let topLostReason: LostReason | null = null;
  for (const reason of LOST_REASONS) {
    if ((lostReasons.get(reason) ?? 0) > (topLostReason ? (lostReasons.get(topLostReason) ?? 0) : 0)) topLostReason = reason;
  }
  const spend = adSpendMxn ?? null;
  return {
    key,
    label,
    kind,
    adSpendMxn: spend,
    entries,
    winners,
    replied,
    calls,
    sessions,
    booked,
    lost,
    bookedRate: entries ? booked / entries : null,
    costPerEntryMxn: spend !== null && entries ? Math.round(spend / entries) : null,
    costPerBookingMxn: spend !== null && booked ? Math.round(spend / booked) : null,
    bookedValueMxn,
    wantsOscarYesRate: wantsAnswers ? wantsYes / wantsAnswers : null,
    answers,
    topLostReason,
  };
}

/**
 * One row per campaign (newest first, as given), then one per other source that has leads, then the total.
 * The total's costs use ad spend over the campaign leads only (manual leads cost nothing in ads).
 */
export function computeResults(leads: readonly LeadForResults[], campaigns: readonly ResultsCampaign[]): ResultsRow[] {
  const byCampaign = new Map<string, LeadForResults[]>();
  const bySource = new Map<string, LeadForResults[]>();
  for (const lead of leads) {
    if (lead.campaignId) byCampaign.set(lead.campaignId, [...(byCampaign.get(lead.campaignId) ?? []), lead]);
    else bySource.set(lead.source, [...(bySource.get(lead.source) ?? []), lead]);
  }

  const rows: ResultsRow[] = campaigns.map((c) => summarize(`campaign:${c.slug}`, c.slug, "campaign", c.adSpendMxn, byCampaign.get(c.id) ?? []));
  // Manual sources in a fixed order, then anything else (e.g. a deleted campaign's slug).
  const sourceOrder = ["contact", ...MANUAL_LEAD_SOURCES];
  const sources = [...bySource.keys()].sort((a, b) => {
    const ia = sourceOrder.indexOf(a), ib = sourceOrder.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.localeCompare(b);
  });
  for (const source of sources) rows.push(summarize(`source:${source}`, SOURCE_LABELS[source] ?? source, "source", null, bySource.get(source)!));

  const totalSpend = campaigns.reduce<number | null>((sum, c) => (c.adSpendMxn === null ? sum : (sum ?? 0) + c.adSpendMxn), null);
  const total = summarize("total", "Total", "total", totalSpend, leads);
  const campaignLeads = leads.filter((l) => l.campaignId && campaigns.some((c) => c.id === l.campaignId));
  const campaignBooked = campaignLeads.filter((l) => reachedStep(l.statuses) >= STEP.apartado).length;
  total.costPerEntryMxn = totalSpend !== null && campaignLeads.length ? Math.round(totalSpend / campaignLeads.length) : null;
  total.costPerBookingMxn = totalSpend !== null && campaignBooked ? Math.round(totalSpend / campaignBooked) : null;
  rows.push(total);
  return rows;
}

const CSV_COLUMNS: [string, (r: ResultsRow) => string | number | null][] = [
  ["Campaña / origen", (r) => r.label],
  ["Inversión MXN", (r) => r.adSpendMxn],
  ["Registros", (r) => r.entries],
  ["Felicitados", (r) => r.winners],
  ["Respondieron", (r) => r.replied],
  ["Llamadas", (r) => r.calls],
  ["Sesiones hechas", (r) => r.sessions],
  ["Apartaron", (r) => r.booked],
  ["% apartaron", (r) => (r.bookedRate === null ? null : Math.round(r.bookedRate * 1000) / 10)],
  ["Costo por registro MXN", (r) => r.costPerEntryMxn],
  ["Costo por apartado MXN", (r) => r.costPerBookingMxn],
  ["Valor apartado MXN", (r) => r.bookedValueMxn],
  ["% quieren a Oscar", (r) => (r.wantsOscarYesRate === null ? null : Math.round(r.wantsOscarYesRate * 1000) / 10)],
  ["Perdidos", (r) => r.lost],
  ["Razón principal de pérdida", (r) => (r.topLostReason ? LOST_REASON_LABELS[r.topLostReason] : null)],
];

/** CSV with a BOM so Excel opens the accents correctly. */
export function resultsToCsv(rows: readonly ResultsRow[]): string {
  const cell = (v: string | number | null) => {
    if (v === null) return "";
    const s = String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [CSV_COLUMNS.map(([h]) => cell(h)).join(","), ...rows.map((r) => CSV_COLUMNS.map(([, f]) => cell(f(r))).join(","))];
  return `﻿${lines.join("\r\n")}\r\n`;
}

/** Oscar's dates are Ciudad Juárez days. Returns the UTC instant when that day starts there. */
export function juarezDayStart(isoDate: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return null;
  const utcGuess = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(utcGuess)) return null;
  // Offset of Juárez at that moment (−6 h or −7 h with daylight saving).
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Ciudad_Juarez",
    hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(new Date(utcGuess));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return new Date(utcGuess + (utcGuess - asUtc));
}

/** Parses ?desde=YYYY-MM-DD&hasta=YYYY-MM-DD (both days included) into a [from, to) range. */
export function parseRange(desde?: string | null, hasta?: string | null): { from?: Date; to?: Date } {
  const from = desde ? juarezDayStart(desde) : null;
  // The end day is included, so the range stops when the next day starts.
  const end = hasta && /^\d{4}-\d{2}-\d{2}$/.test(hasta) ? new Date(`${hasta}T00:00:00Z`) : null;
  const to = end && !Number.isNaN(end.getTime()) ? juarezDayStart(new Date(end.getTime() + 86_400_000).toISOString().slice(0, 10)) : null;
  return { ...(from ? { from } : {}), ...(to ? { to } : {}) };
}
