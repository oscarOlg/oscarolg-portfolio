import { notFound } from "next/navigation";

/** Any unknown path under a locale → the localized 404 (next-intl pattern). */
export default function CatchAll() {
  notFound();
}
