import { getImageProps } from "next/image";
import type { Locale } from "next-intl";
import { photoAlt, type Photo } from "@/lib/photos";

/**
 * Full-bleed hero with a portrait photo on phones and a landscape one from 768px up.
 * One <picture>, so the browser downloads only the photo it shows. Preloaded (it's the LCP).
 */
export function ArtDirectedHero({ mobile, desktop, locale }: { mobile: Photo; desktop: Photo; locale: Locale }) {
  const common = { alt: photoAlt(desktop, locale), sizes: "100vw", fill: true, priority: true } as const;
  const { props: m } = getImageProps({ ...common, src: mobile.cloudinaryId });
  const { props: d } = getImageProps({ ...common, src: desktop.cloudinaryId });
  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={d.srcSet} sizes={d.sizes} />
      <source media="(max-width: 767px)" srcSet={m.srcSet} sizes={m.sizes} />
      <img {...m} alt={photoAlt(mobile, locale)} className="object-cover" />
    </picture>
  );
}
