import { defineRouting } from "next-intl/routing";

/**
 * Spanish lives at the root (`/bodas`), English under `/en` (`/en/weddings`).
 * `localeDetection: false`: the URL decides the language; we never redirect on Accept-Language.
 * Add each new page here with its Spanish and English path.
 */
export const routing = defineRouting({
  locales: ["es", "en"],
  defaultLocale: "es",
  localePrefix: "as-needed",
  localeDetection: false,
  pathnames: {
    "/": "/",
    "/bodas": { es: "/bodas", en: "/weddings" },
    "/contacto": { es: "/contacto", en: "/contact" },
    "/portafolio": { es: "/portafolio", en: "/portfolio" },
    "/sobre-mi": { es: "/sobre-mi", en: "/about" },
    "/landing/[slug]": "/landing/[slug]",
    "/locaciones": { es: "/locaciones", en: "/photo-locations" },
    "/aviso-de-privacidad": { es: "/aviso-de-privacidad", en: "/privacy" },
  },
});

export type Locale = (typeof routing.locales)[number];
