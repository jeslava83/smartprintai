// ── Design Engine — Stage 5 starting priors ──────────────────────────────
// Sourced from the 189-industry catalog. Free-text industry input is
// matched against it; if nothing matches, DEFAULT_STYLE_HINTS applies.

import { findIndustry, DEFAULT_INDUSTRY_STYLES } from "./content/industries";
import type { ArtDirection } from "./types";

export const DEFAULT_STYLE_HINTS: ArtDirection[] = DEFAULT_INDUSTRY_STYLES;

export function styleHintsForIndustry(freeTextIndustry: string): ArtDirection[] {
  const match = findIndustry(freeTextIndustry);
  return match ? match.defaultStyles : DEFAULT_STYLE_HINTS;
}
