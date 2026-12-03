import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Oscar Olg Photography",
  // Not public yet: keep the skeleton out of search results.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="bg-paper text-ink font-sans antialiased">{children}</body>
    </html>
  );
}
