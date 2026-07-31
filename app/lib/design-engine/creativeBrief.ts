// ── Design Engine — Stage 6 ──────────────────────────────────────────────
// Pure function: combine everything decided so far into one internal
// document. Nothing is sent to the image model yet — that's stage 7/8.

import type { CreativeBrief, DesignInput, BrandPersonality, StyleSelection, ArtDirection, IndustryProfile } from "./types";
import { UNIVERSAL_RULES, FORBIDDEN } from "./rulesAndLayout";
import { bestOf } from "./knowledgeBase";
import { ctasForLang } from "./content/ctas";
import { LAYOUTS } from "./content/layouts";
import { heroRefsForIndustry } from "./content/heroImages";
import { findIndustry } from "./content/industries";

export function buildCreativeBrief(
  input: DesignInput,
  personality: BrandPersonality,
  style: StyleSelection,
  direction: ArtDirection,
  profile: IndustryProfile
): CreativeBrief {
  // Stage 12-aware CTA pick: bias toward whatever CTA signature has
  // performed best for this industry before, within the right language.
  const lang = input.lang || "es";
  const langPool = ctasForLang(lang);
  const ctaId = bestOf(profile.weights.cta, langPool.map((c) => c.id));
  const cta = langPool.find((c) => c.id === ctaId) || langPool[0];

  // Stage 12-aware layout pick, same idea.
  const layoutId = bestOf(profile.weights.layout, LAYOUTS.map((l) => l.id));
  const layout = LAYOUTS.find((l) => l.id === layoutId) || LAYOUTS[0];

  // Documented hero-image reference (catalog only, no generated image) —
  // gives the master prompt one more concrete, industry-specific anchor
  // for the icon/iconography section.
  const matched = findIndustry(input.industry);
  const refs = matched ? heroRefsForIndustry(matched.id) : [];
  const heroRef = refs.find((r) => r.shotType === "signatureSymbol") || refs[0];

  return {
    objective: `A ${personality.premiumLevel}-tier ${direction.toLowerCase()} business card for ${input.company} that reads as ${personality.traits.join(", ")} to ${personality.clientType}.`,
    clientType: personality.clientType,
    emotion: personality.traits.join(", "),
    palette: style.palette,
    typography: style.typography,
    style: direction,
    composition: style.composition,
    layoutInstruction: layout.instruction,
    textures: style.graphicStyle,
    iconography: heroRef
      ? `${heroRef.description} Use this as inspiration for the logo icon — never a person or human figure.`
      : `Object/symbol icons relevant to ${input.industry} — never people.`,
    lighting: "Soft directional studio lighting, flat-lay presentation on a premium surface.",
    detailLevel:
      personality.premiumLevel === "luxury"
        ? "high-detail, refined, minimal ornamentation"
        : "clean and confident, moderate detail",
    visualHierarchy: style.visualHierarchy,
    cta: cta.text,
    ctaId: cta.id,
    layoutId: layout.id,
    heroImageHint: heroRef?.description || "",
    rules: UNIVERSAL_RULES,
    forbidden: FORBIDDEN,
    input,
  };
}
