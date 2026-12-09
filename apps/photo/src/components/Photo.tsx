import Image from "next/image";
import type { Locale } from "next-intl";
import { photoAlt, type Photo as PhotoData } from "@/lib/photos";

type Props = {
  photo: PhotoData;
  locale: Locale;
  /** Required: how wide the photo is on screen, e.g. "(min-width: 768px) 50vw, 100vw". */
  sizes: string;
  priority?: boolean;
  fill?: boolean;
  className?: string;
};

/** next/image for a stored photo, with the alt text in the page's language. */
export function Photo({ photo, locale, sizes, priority = false, fill = false, className }: Props) {
  const dims = fill ? { fill: true } : { width: photo.width, height: photo.height };
  return (
    <Image
      src={photo.cloudinaryId}
      alt={photoAlt(photo, locale)}
      sizes={sizes}
      priority={priority}
      className={className}
      {...dims}
    />
  );
}
