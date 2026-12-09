/** Testimonials. Fixture today; session 3 moves them to the DB. */
import type { Locale } from "next-intl";
import data from "@/content/testimonials.json";
import type { Photo } from "./photos";

export type Testimonial = { id: string; names: string; quote: string; photo?: Photo };

export async function getFeaturedTestimonial(locale: Locale): Promise<Testimonial | null> {
  const t = data.items[0];
  return t ? { id: t.id, names: t.names, quote: t.quote[locale], photo: "photo" in t ? t.photo : undefined } : null;
}

export async function getTestimonials(locale: Locale): Promise<Testimonial[]> {
  return data.items.map((t) => ({ id: t.id, names: t.names, quote: t.quote[locale], photo: "photo" in t ? t.photo : undefined }));
}
