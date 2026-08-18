// ── Tidying what the customer typed, before it becomes a printed card ────
// People fill forms in a hurry: "jair eslava", "7144235447". The prompt says
// to copy contact data character for character — which is the right rule,
// and it means a lowercase name gets printed lowercase. So the cleanup has
// to happen here, in code, before the text ever reaches the model. Doing it
// deterministically also keeps the previews and the final render in
// agreement, which asking the model to "fix the spelling" would not.

import type { ConceptInput } from "./conceptTypes";

/**
 * Words that stay lowercase inside a name — "Juan de la Cruz", not "Juan De
 * La Cruz". Never applied to the first word.
 */
const PARTICLES = new Set([
  "de", "del", "la", "las", "los", "y", "e", "da", "das", "do", "dos",
  "van", "von", "der", "di", "el", "al", "bin",
]);

/**
 * Title-cases a person's name while leaving anything that already looks
 * deliberate alone. "MARÍA" stays "María", "jair eslava" becomes "Jair
 * Eslava", and "McDonald" or "O'Brien" keep their inner capitals.
 */
export function titleCaseName(value: string): string {
  const trimmed = value.trim().replace(/\s+/g, " ");
  if (!trimmed) return trimmed;

  return trimmed
    .split(" ")
    .map((word, i) => {
      const lower = word.toLocaleLowerCase("es");
      if (i > 0 && PARTICLES.has(lower)) return lower;
      // Capitalise after a hyphen or an apostrophe too: "ana-maría",
      // "o'brien" → "Ana-María", "O'Brien".
      return lower.replace(/(^|[-'’])(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toLocaleUpperCase("es"));
    })
    .join(" ");
}

/**
 * Company names get the lightest touch: only an all-lowercase one is
 * title-cased. An all-caps company name is usually the brand's real
 * treatment ("ESLAVA MECHANIC SOLUTIONS"), and mixed case is already a
 * deliberate choice — neither is ours to rewrite.
 */
export function normalizeCompany(value: string): string {
  const trimmed = value.trim().replace(/\s+/g, " ");
  if (!trimmed) return trimmed;
  const hasUpper = /\p{Lu}/u.test(trimmed);
  return hasUpper ? trimmed : titleCaseName(trimmed);
}

/**
 * US numbers become 714-423-5447 however they were typed — run together,
 * with parentheses, dots or spaces. A leading country code 1 is dropped
 * since every shipment is domestic. Anything that isn't a 10-digit US
 * number is left exactly as the customer wrote it: an international number
 * or an extension is not ours to reformat.
 */
export function formatUsPhone(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;

  const digits = trimmed.replace(/\D/g, "");
  const local = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (local.length !== 10) return trimmed;

  return `${local.slice(0, 3)}-${local.slice(3, 6)}-${local.slice(6)}`;
}

/**
 * The single place this cleanup happens. Applied server-side on both paths
 * that reach the image model — the concept previews and the snapshot the
 * paid render is built from — so the card the customer approves and the
 * card that gets printed carry identical text.
 */
export function normalizeContactInput<T extends ConceptInput>(input: T): T {
  return {
    ...input,
    name: input.name ? titleCaseName(input.name) : input.name,
    company: input.company ? normalizeCompany(input.company) : input.company,
    phone: input.phone ? formatUsPhone(input.phone) : input.phone,
    email: input.email ? input.email.trim() : input.email,
    website: input.website ? input.website.trim() : input.website,
  };
}
