"use client";
import { buttonClasses } from "@oscarolg/ui";
import { useEffect, useState } from "react";

/**
 * Mobile-only bar with the campaign CTA. Shows once the hero is off screen and hides while the
 * form is on screen, so it never covers the fields.
 */
export function StickyCta({ label, heroId, formId }: { label: string; heroId: string; formId: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = document.getElementById(heroId);
    const form = document.getElementById(formId);
    if (!hero || !form) return;
    const onScreen = new Map<Element, boolean>();
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) onScreen.set(e.target, e.isIntersecting);
      setVisible(!onScreen.get(hero) && !onScreen.get(form));
    });
    observer.observe(hero);
    observer.observe(form);
    return () => observer.disconnect();
  }, [heroId, formId]);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 px-4 pt-3 backdrop-blur transition-[transform,opacity] duration-300 motion-reduce:transition-none md:hidden ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0"
      }`}
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      aria-hidden={!visible}
    >
      <a href={`#${formId}`} tabIndex={visible ? 0 : -1} className={buttonClasses("primary", "w-full")}>
        {label}
      </a>
    </div>
  );
}
