"use client";
import { buttonClasses } from "@oscarolg/ui";
import { useTranslations } from "next-intl";
import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";

/**
 * Favourite locations, kept in the URL (?favoritas=a,b) so a reload or a shared link keeps them.
 * No cookies, no storage. The bar sends the list to Oscar on WhatsApp.
 */
type Ctx = { favourites: string[]; toggle: (slug: string) => void };
const FavouritesContext = createContext<Ctx>({ favourites: [], toggle: () => {} });
const PARAM = "favoritas";

const EVENT = "favourites-change";
const subscribe = (onChange: () => void) => {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("popstate", onChange);
  };
};
const readUrl = () => new URLSearchParams(window.location.search).get(PARAM) ?? "";

export function FavouritesProvider({ children, names }: { children: ReactNode; names: Record<string, string> }) {
  // The URL is the single source of truth; the server renders with no favourites.
  const raw = useSyncExternalStore(subscribe, readUrl, () => "");
  const favourites = useMemo(() => (raw ? raw.split(",").filter((s) => s in names) : []), [raw, names]);

  const toggle = useCallback((slug: string) => {
    const current = readUrl().split(",").filter(Boolean);
    const next = current.includes(slug) ? current.filter((s) => s !== slug) : [...current, slug];
    const url = new URL(window.location.href);
    if (next.length) url.searchParams.set(PARAM, next.join(","));
    else url.searchParams.delete(PARAM);
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  const value = useMemo(() => ({ favourites, toggle }), [favourites, toggle]);
  return (
    <FavouritesContext.Provider value={value}>
      {children}
      <FavouritesBar names={names} />
    </FavouritesContext.Provider>
  );
}

export function FavouriteButton({ slug, name }: { slug: string; name: string }) {
  const t = useTranslations("locations");
  const { favourites, toggle } = useContext(FavouritesContext);
  const on = favourites.includes(slug);
  return (
    <button
      type="button"
      onClick={() => toggle(slug)}
      aria-pressed={on}
      aria-label={on ? t("unfav", { name }) : t("fav", { name })}
      className="flex size-11 shrink-0 items-center justify-center rounded-full text-2xl touch-manipulation hover:bg-sand focus-visible:outline-2 focus-visible:outline-accent-ink"
    >
      <span aria-hidden="true" className={on ? "text-error" : "text-muted"}>
        {on ? "♥" : "♡"}
      </span>
    </button>
  );
}

function FavouritesBar({ names }: { names: Record<string, string> }) {
  const t = useTranslations("locations");
  const { favourites } = useContext(FavouritesContext);
  if (favourites.length === 0) return null;
  const number = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
  const text = `${t("favIntro")}\n${favourites.map((s) => `• ${names[s]}`).join("\n")}`;
  return (
    <div
      data-hide-floating-cta=""
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 px-4 pt-3 backdrop-blur"
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
        <p className="font-bold" aria-live="polite">
          {t("favCount", { count: favourites.length })}
        </p>
        <a href={`https://wa.me/${number}?text=${encodeURIComponent(text)}`} className={buttonClasses("primary")}>
          {t("favSend")}
        </a>
      </div>
    </div>
  );
}
