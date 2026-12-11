"use server";
import { getDb, setCampaignActive } from "@oscarolg/db";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/server";

/**
 * Turns a campaign on or off. Off: its landing page shows "promotion ended" (never a 404, ads may
 * still link to it) and the home/locations pages stop featuring it.
 */
export async function toggleCampaign(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formData.get("id");
  const active = formData.get("active") === "true";
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return;
  await setCampaignActive(getDb(), id, active);
  revalidatePath("/[locale]", "layout"); // landing pages, home, locations…
  revalidatePath("/sitemap.xml"); // lists open campaigns only
  revalidatePath("/admin/campanas");
}
