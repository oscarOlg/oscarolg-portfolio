"use server";
import { getDb, setCampaignAdSpend } from "@oscarolg/db";
import { revalidatePath } from "next/cache";
import { parsePrice } from "@/lib/admin/package-form";
import { requireAdmin } from "@/lib/auth/server";

/** Ad spend for one campaign, typed in from Meta Ads Manager. Empty clears it. */
export async function saveAdSpend(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formData.get("campaignId");
  const value = parsePrice(String(formData.get("adSpendMxn") ?? ""));
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id) || value === "invalid") return;
  await setCampaignAdSpend(getDb(), id, value);
  revalidatePath("/admin/resultados");
}
