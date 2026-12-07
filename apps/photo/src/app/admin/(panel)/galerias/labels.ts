// Safe for client components: imports only types from @oscarolg/db. Importing values from it
// would pull the Postgres driver into the browser bundle.
import type { GalleryType } from "@oscarolg/db";

export const TYPE_LABELS: Record<GalleryType, string> = {
  wedding: "Boda",
  portrait: "Retrato",
  collab: "Colaboración",
};

export const TYPE_OPTIONS = Object.keys(TYPE_LABELS) as GalleryType[];
