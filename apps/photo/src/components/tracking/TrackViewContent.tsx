"use client";
import { useEffect } from "react";
import { trackViewContent } from "@/lib/analytics";

/** Fires ViewContent once when the page loads. Waits a moment so the scripts can initialise. */
export function TrackViewContent({ name }: { name: string }) {
  useEffect(() => {
    const t = setTimeout(() => trackViewContent(name), 1500);
    return () => clearTimeout(t);
  }, [name]);
  return null;
}
