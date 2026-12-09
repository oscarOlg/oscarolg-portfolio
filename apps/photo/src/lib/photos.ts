import type { Locale } from "@/i18n/routing";

/** A photo as stored in the DB (ADR 0008). `cloudinaryId` is the src for next/image. */
export type Photo = {
  cloudinaryId: string;
  width: number;
  height: number;
  altEs: string;
  altEn: string;
};

export function photoAlt(photo: Photo, locale: Locale): string {
  return locale === "en" ? photo.altEn : photo.altEs;
}
