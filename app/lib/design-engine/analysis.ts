// ── Design Engine — Stages 1 & 2 ────────────────────────────────────────
// Stage 1 (analyze the industry -> Brand Personality) and Stage 2 (select
// palette/typography/composition/etc.) share a single model call to keep
// latency and cost down. The response schema still keeps their outputs
// as two separate, clearly-typed objects.

import { chatJSON } from "./openaiClient";
import { bestOf } from "./knowledgeBase";
import type { BrandPersonality, StyleSelection, DesignInput, IndustryProfile } from "./types";
import { PALETTES } from "./content/palettes";
import { randomComposition } from "./content/compositions";

const TYPOGRAPHY_FALLBACKS = [
  "Montserrat Black + Inter",
  "Anton + Work Sans",
  "Playfair Display + Lato",
  "Bebas Neue + Roboto",
  "Poppins Black + Poppins Light",
  "Oswald + Open Sans",
];

export async function analyzeAndSelect(
  input: DesignInput,
  profile: IndustryProfile
): Promise<{ personality: BrandPersonality; style: StyleSelection }> {
  const system = `You are a senior brand strategist and art director at a top branding agency.
Given a small business's info, return ONLY a JSON object with two keys:
1) "personality": your read on the brand's positioning — {premiumLevel: "budget"|"mid"|"premium"|"luxury", clientType, market, competitionLevel: "low"|"medium"|"high", traits: string[]}
2) "style": concrete design decisions — {palette: {primary,secondary,accent,neutral} as hex codes, typography: {primary,secondary} as real font-pairing names, composition (one sentence describing the structural layout), photographyStyle, graphicStyle, visualHierarchy: string[] listing element order from most to least visually dominant}
Be decisive and specific — never vague answers like "modern colors"; give real hex values and real typeface names.`;

  const learnedHint =
    profile.sampleCount > 0
      ? `\nHistorical signal for this exact industry (${profile.sampleCount} past designs on record): when it fits this brief, lean toward palette/typography/composition choices that have performed well before rather than starting from scratch.`
      : "";

  const user = `Business: ${input.company}
Industry: ${input.industry}
Services: ${input.services}
Client-requested colors: ${input.colors || "none specified — you decide"}
Preferred art direction (if any): ${input.preferredStyle || "none specified — you decide"}
${learnedHint}
Return JSON in exactly this shape:
{"personality":{"premiumLevel":"mid","clientType":"...","market":"...","competitionLevel":"medium","traits":["...","..."]},
"style":{"palette":{"primary":"#...","secondary":"#...","accent":"#...","neutral":"#..."},"typography":{"primary":"...","secondary":"..."},"composition":"...","photographyStyle":"...","graphicStyle":"...","visualHierarchy":["logo","company","name","contact","cta"]}}`;

  try {
    return await chatJSON<{ personality: BrandPersonality; style: StyleSelection }>(system, user);
  } catch (e) {
    console.error("analyzeAndSelect fallback (model call failed):", e);
    // Keep the pipeline alive even if the analysis call fails — fall back
    // to a safe, generic-but-reasonable default biased by learned weights,
    // drawn from the real 320-palette pool and the 2,800-combo composition
    // engine instead of two hardcoded values.
    const paletteId = bestOf(profile.weights.palette, PALETTES.map((p) => p.id));
    const palette = PALETTES.find((p) => p.id === paletteId) || PALETTES[0];
    const compositionId = Object.keys(profile.weights.composition).length
      ? bestOf(profile.weights.composition, Object.keys(profile.weights.composition))
      : randomComposition().id;
    const composed = randomComposition(hashSeed(compositionId));

    return {
      personality: {
        premiumLevel: "mid",
        clientType: "local homeowners and small businesses",
        market: "regional / local service area",
        competitionLevel: "medium",
        traits: ["trustworthy", "professional", "reliable"],
      },
      style: {
        palette: { primary: palette.primary, secondary: palette.secondary, accent: palette.accent, neutral: palette.neutral },
        typography: { primary: bestOf(profile.weights.typography, TYPOGRAPHY_FALLBACKS), secondary: "Inter" },
        composition: composed.text,
        photographyStyle: "clean studio flat-lay",
        graphicStyle: "flat vector icon badges",
        visualHierarchy: ["logo", "company", "name", "contact", "cta"],
      },
    };
  }
}

/** Turn any string id into a stable numeric seed for the composition engine. */
function hashSeed(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
