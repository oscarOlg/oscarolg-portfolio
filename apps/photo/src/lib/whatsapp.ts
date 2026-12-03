import site from "@/content/site.json";

/** wa.me link with a pre-filled message. */
export function whatsappUrl(text?: string, number: string = site.whatsappNumber): string {
  const digits = number.replace(/\D/g, "");
  return text ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : `https://wa.me/${digits}`;
}

/**
 * Fills `{key}` placeholders. A line whose placeholders are all empty is dropped, so optional
 * fields the couple skipped don't show up as "Pareja: " in the message.
 */
export function fillTemplate(template: string, values: Record<string, string | undefined>): string {
  const placeholder = /\{([\w.]+)\}/g;
  return template
    .split("\n")
    .flatMap((line) => {
      const keys = [...line.matchAll(placeholder)].map((m) => m[1]!);
      if (keys.length > 0 && keys.every((k) => !values[k]?.trim())) return [];
      return [line.replace(placeholder, (_, k: string) => values[k]?.trim() ?? "")];
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** "2027-06" → "junio de 2027"; "2027-06-12" → "12 de junio de 2027". Other values pass through. */
export function formatWeddingDate(value: string | undefined, locale: string): string | undefined {
  if (!value) return undefined;
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(value);
  if (!m) return value;
  const [, y, mo, d] = m;
  const date = new Date(Date.UTC(Number(y), Number(mo) - 1, d ? Number(d) : 1));
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-MX", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    ...(d ? { day: "numeric" } : {}),
  }).format(date);
}
