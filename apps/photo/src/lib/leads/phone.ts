// Phone numbers as people type them in Juárez and El Paso: "656 123 4567", "(915) 555-0100",
// "+52 1 656…", "52656…". We keep what they typed and, when we can tell the country, an E.164
// version (+52… / +1…) so Oscar can tap it in /admin.

/** US area codes around the border. Every other 10-digit number is assumed to be Mexican. */
const US_AREA_CODES = new Set(["915", "575", "432", "505", "806", "325"]);

export function phoneDigits(raw: string): string {
  return raw.replace(/\D/g, "");
}

/** Loose check for the form: between 7 and 15 digits (the E.164 maximum). */
export function isPlausiblePhone(raw: string): boolean {
  const n = phoneDigits(raw).length;
  return n >= 7 && n <= 15;
}

/** Returns +52XXXXXXXXXX / +1XXXXXXXXXX, or null when the country can't be told. */
export function normalizePhone(raw: string): string | null {
  const trimmed = raw.trim();
  const digits = phoneDigits(trimmed);

  if (trimmed.startsWith("+") || trimmed.startsWith("00")) {
    const intl = trimmed.startsWith("00") ? digits.slice(2) : digits;
    // Old Mexican mobile format: +52 1 + 10 digits. WhatsApp uses it without the 1.
    if (intl.startsWith("521") && intl.length === 13) return `+52${intl.slice(3)}`;
    return intl.length >= 8 && intl.length <= 15 ? `+${intl}` : null;
  }
  if (digits.length === 10) {
    return US_AREA_CODES.has(digits.slice(0, 3)) ? `+1${digits}` : `+52${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (digits.length === 12 && digits.startsWith("52")) return `+${digits}`;
  if (digits.length === 13 && digits.startsWith("521")) return `+52${digits.slice(3)}`;
  return null;
}
