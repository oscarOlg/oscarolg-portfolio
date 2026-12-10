import { getLocale, getTranslations } from "next-intl/server";
import { whatsappHref } from "@/lib/whatsapp-cta";
import site from "@/content/site.json";
import { Link } from "@/i18n/navigation";
import { CookieNote } from "./CookieNote";


export async function SiteFooter() {
  const t = await getTranslations("footer");
  const s = await getTranslations("site");
  const nav = await getTranslations("nav");
  const locale = await getLocale();
  const link = "inline-flex min-h-11 items-center underline-offset-4 hover:text-ink hover:underline";

  return (
    <footer data-hide-floating-cta="" className="border-t border-line bg-sand px-4 pt-10 pb-8 text-muted md:px-8">
      <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-3">
        <div>
          <p className="font-serif text-lg uppercase tracking-[0.15em] text-ink" translate="no">
            Oscar Olg
          </p>
          <p className="mt-2">{s("tagline")}</p>
          <p className="mt-1 text-sm">{t("location")}</p>
        </div>
        <ul>
          <li>
            <Link href="/portafolio" className={link}>
              {nav("portfolio")}
            </Link>
          </li>
          <li>
            <Link href="/bodas" className={link}>
              {nav("weddings")}
            </Link>
          </li>
          <li>
            <Link href="/locaciones" className={link}>
              {nav("locations")}
            </Link>
          </li>
          <li>
            <Link href="/sobre-mi" className={link}>
              {nav("about")}
            </Link>
          </li>
          <li>
            <Link href="/contacto" className={link}>
              {nav("contact")}
            </Link>
          </li>
          <li>
            <Link href="/aviso-de-privacidad" className={link}>
              {s("privacy")}
            </Link>
          </li>
        </ul>
        <div>
          <p className="font-bold text-ink">{t("followUs")}</p>
          <ul className="mt-1">
            <li>
              <a href={site.instagram} className={link} rel="noopener">
                Instagram
              </a>
            </li>
            <li>
              <a href={site.facebook} className={link} rel="noopener">
                Facebook
              </a>
            </li>
            <li>
              <a href={whatsappHref("general", locale)} className={link}>
                WhatsApp
              </a>
            </li>
          </ul>
        </div>
      </div>
      <p className="mx-auto mt-8 max-w-6xl text-sm">
        © {new Date().getFullYear()} {s("name")}. {s("rights")}
      </p>
      <CookieNote className="mx-auto max-w-6xl text-sm" />
    </footer>
  );
}
