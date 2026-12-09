"use client";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";

export type GridPhoto = { src: string; width: number; height: number; alt: string };

/**
 * Masonry grid; tapping a photo opens it full screen in a native <dialog>.
 * Keyboard: ← → to move, Esc to close (native). Touch: swipe left/right.
 * The dialog returns focus to the photo you opened when it closes.
 */
export function PortfolioGrid({ photos }: { photos: GridPhoto[] }) {
  const t = useTranslations("portfolio");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);
  const total = photos.length;

  const go = useCallback((delta: number) => setIndex((i) => (i === null ? i : (i + delta + total) % total)), [total]);

  function open(i: number) {
    setIndex(i);
    dialogRef.current?.showModal();
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    const onClose = () => setIndex(null);
    dialog.addEventListener("keydown", onKey);
    dialog.addEventListener("close", onClose);
    return () => {
      dialog.removeEventListener("keydown", onKey);
      dialog.removeEventListener("close", onClose);
    };
  }, [go]);

  const current = index === null ? null : photos[index];
  const control =
    "flex size-12 shrink-0 items-center justify-center rounded-full bg-paper/10 text-3xl text-paper hover:bg-paper/20 focus-visible:outline-2 focus-visible:outline-paper";

  return (
    <>
      <ul className="columns-2 gap-2 md:columns-3 md:gap-3">
        {photos.map((photo, i) => (
          <li key={photo.src} className="mb-2 break-inside-avoid md:mb-3">
            <button
              type="button"
              onClick={() => open(i)}
              aria-label={t("open", { n: i + 1, total, alt: photo.alt })}
              className="block w-full cursor-zoom-in touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink"
            >
              <Image
                src={photo.src}
                alt=""
                width={photo.width}
                height={photo.height}
                sizes="(min-width: 768px) 33vw, 50vw"
                priority={i < 4}
                className="h-auto w-full"
              />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        aria-label={current?.alt}
        className="m-0 h-dvh max-h-none w-screen max-w-none overscroll-contain bg-ink p-0 backdrop:bg-ink"
        onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          const start = touchX.current;
          const end = e.changedTouches[0]?.clientX;
          if (start !== null && end !== undefined && Math.abs(end - start) > 50) go(end < start ? 1 : -1);
          touchX.current = null;
        }}
      >
        {current && (
          <div className="relative flex h-full w-full flex-col">
            <div className="flex items-center justify-between p-3 text-paper" style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}>
              <p className="text-sm tabular-nums" aria-live="polite">
                {t("counter", { n: (index ?? 0) + 1, total })}
              </p>
              <button type="button" onClick={() => dialogRef.current?.close()} aria-label={t("close")} className={control}>
                ×
              </button>
            </div>
            <div className="relative min-h-0 flex-1">
              <Image key={current.src} src={current.src} alt={current.alt} fill sizes="100vw" className="object-contain" />
            </div>
            <div
              className="flex items-center justify-between p-3"
              style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
            >
              <button type="button" onClick={() => go(-1)} aria-label={t("prev")} className={control}>
                ‹
              </button>
              <p className="mx-3 line-clamp-2 text-center text-sm text-paper/80">{current.alt}</p>
              <button type="button" onClick={() => go(1)} aria-label={t("next")} className={control}>
                ›
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
