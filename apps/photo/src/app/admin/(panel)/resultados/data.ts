import { type Db, listCampaigns, listLeadsForResults } from "@oscarolg/db";
import { type ResultsRow, computeResults, parseRange } from "@/lib/admin/results";

export type ResultsData = {
  rows: ResultsRow[];
  campaignIds: Record<string, string>;
  /** Question text (Spanish) per multiple-choice field id, from the campaigns. */
  questionLabels: Record<string, string>;
};

/** Shared by the page, the CSV export and the API: same numbers everywhere. */
export async function loadResults(db: Db, desde?: string | null, hasta?: string | null): Promise<ResultsData> {
  const [campaigns, leads] = await Promise.all([listCampaigns(db), listLeadsForResults(db, parseRange(desde, hasta))]);
  // Newest campaigns first (by start date, else creation).
  const sorted = [...campaigns].sort(
    (a, b) => (b.startsAt ?? b.createdAt).getTime() - (a.startsAt ?? a.createdAt).getTime(),
  );
  return {
    rows: computeResults(leads, sorted.map((c) => ({ id: c.id, slug: c.slug, adSpendMxn: c.adSpendMxn }))),
    campaignIds: Object.fromEntries(sorted.map((c) => [`campaign:${c.slug}`, c.id])),
    questionLabels: Object.fromEntries(sorted.flatMap((c) => c.fields.map((f) => [f.id, f.label.es] as const))),
  };
}
