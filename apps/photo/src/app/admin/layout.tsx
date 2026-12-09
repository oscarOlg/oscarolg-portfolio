import type { Metadata } from "next";
import type { ReactNode } from "react";
import { lato, playfair } from "../fonts";
import "../globals.css";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

// A root layout of its own: public pages get <html lang> from app/[locale]/layout.tsx,
// and the admin is always in Spanish.
export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${playfair.variable} ${lato.variable}`}>
      <body className="min-h-dvh bg-neutral-100 font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
