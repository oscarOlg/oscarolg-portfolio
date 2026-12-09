import localFont from "next/font/local";

// Self-hosted from @fontsource (no request to Google at build or run time).
// Only the weights the site uses: Playfair 400 (+ italic for one heading), Lato 400/700.
export const playfair = localFont({
  variable: "--font-playfair",
  display: "swap",
  src: [
    { path: "../../node_modules/@fontsource/playfair-display/files/playfair-display-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../node_modules/@fontsource/playfair-display/files/playfair-display-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
});

export const lato = localFont({
  variable: "--font-lato",
  display: "swap",
  src: [
    { path: "../../node_modules/@fontsource/lato/files/lato-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../node_modules/@fontsource/lato/files/lato-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
});
