// ── Design Engine — Stage 5 ──────────────────────────────────────────────

import type { ArtDirection, IndustryProfile } from "./types";
import { bestOf } from "./knowledgeBase";
import { styleHintsForIndustry } from "./industryPriors";
import { ALL_ART_DIRECTION_IDS } from "./content/artDirections";

export function chooseArtDirection(
  industry: string,
  preferredStyle: ArtDirection | undefined,
  profile: IndustryProfile
): ArtDirection {
  // 1) explicit client preference always wins, if it's a real style id
  if (preferredStyle && ALL_ART_DIRECTION_IDS.includes(preferredStyle)) return preferredStyle;

  // 2) otherwise let learned weights pick among this industry's usual
  //    candidates (from the 189-industry catalog), falling back to a
  //    generic default if there's no history yet
  const hints = styleHintsForIndustry(industry);
  return bestOf(profile.weights.style, hints);
}
