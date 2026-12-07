// Plain-Spanish names for the photo spots on the site. Types only from @oscarolg/db (client-safe).
import type { PhotoSlot } from "@oscarolg/db";

export const SLOT_INFO: { slot: PhotoSlot; label: string; hint: string; single?: true }[] = [
  { slot: "home-hero-mobile", label: "Inicio · portada en celular", hint: "1 foto vertical", single: true },
  { slot: "home-hero-desktop", label: "Inicio · portada en computadora", hint: "1 foto horizontal", single: true },
  { slot: "home-gallery", label: "Inicio · galería", hint: "6 fotos" },
  { slot: "home-approach", label: "Inicio · «Mi enfoque»", hint: "1 foto", single: true },
  { slot: "portfolio", label: "Portafolio", hint: "24–36 fotos" },
  { slot: "weddings-hero-mobile", label: "Bodas · portada en celular", hint: "1 foto vertical", single: true },
  { slot: "weddings-hero-desktop", label: "Bodas · portada en computadora", hint: "1 foto horizontal", single: true },
  { slot: "weddings-strip", label: "Bodas · tira de fotos", hint: "3 fotos" },
];

export const isSlot = (v: unknown): v is PhotoSlot => SLOT_INFO.some((s) => s.slot === v);
