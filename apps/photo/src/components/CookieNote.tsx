import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

/** One-line cookie notice with a link to the privacy notice. Informational only, no banner (Oscar, 2026-12-10). */
export async function CookieNote({ className }: { className?: string }) {
  const t = await getTranslations("footer");
  return (
    <p className={className}>
      {t.rich("cookieNote", {
        link: (chunks) => (
          <Link href="/aviso-de-privacidad" className="inline-flex min-h-11 items-center underline underline-offset-2 hover:text-ink">
            {chunks}
          </Link>
        ),
      })}
    </p>
  );
}
