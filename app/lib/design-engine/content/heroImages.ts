// ── Design Engine — Hero Image reference catalog (1,134 documented refs) ─
// IMPORTANT: these are NOT generated images. Each entry is a structured,
// documented description — a ready-to-use text reference for (a) future
// stock-photo curation, (b) feeding extra flavor into the master prompt's
// iconography section, or (c) briefing a human designer. Generating 1,000+
// actual images with gpt-image-2 would cost real money per image and was
// intentionally skipped per your call — this catalog is free and instant,
// and upgrades to real images later without changing its structure.

import { INDUSTRIES } from "./industries";

export type ShotType = "toolIcon" | "environment" | "productResult" | "materialTexture" | "actionMoment" | "signatureSymbol";

const SHOT_TEMPLATES: Record<ShotType, (industryEn: string) => string> = {
  toolIcon: (i) => `Close-up macro shot of the primary tool or object symbolic of ${i}, isolated on a clean background — suitable as a logo icon reference.`,
  environment: (i) => `Wide environmental shot of a typical ${i} workspace or setting, natural lighting, professional atmosphere.`,
  productResult: (i) => `Finished-result shot showcasing the outcome of ${i} work — the polished, completed product or service result.`,
  materialTexture: (i) => `Macro texture shot of a material characteristic of ${i} (wood grain, metal, fabric, stone, etc.) for background texture reference.`,
  actionMoment: (i) => `Candid action shot of a professional actively performing ${i} work, hands-on and in motion, no visible faces per house style.`,
  signatureSymbol: (i) => `Iconic symbol or silhouette instantly associated with ${i}, simplified into a clean line-icon reference.`,
};

export const SHOT_TYPES: ShotType[] = ["toolIcon", "environment", "productResult", "materialTexture", "actionMoment", "signatureSymbol"];

export interface HeroImageRef {
  id: string;            // "roofing__toolIcon"
  industryId: string;
  industryEn: string;
  industryEs: string;
  shotType: ShotType;
  description: string;   // documented reference text — not an image
}

export function generateHeroImageRefs(): HeroImageRef[] {
  const out: HeroImageRef[] = [];
  for (const ind of INDUSTRIES) {
    for (const shot of SHOT_TYPES) {
      out.push({
        id: `${ind.id}__${shot}`,
        industryId: ind.id,
        industryEn: ind.en,
        industryEs: ind.es,
        shotType: shot,
        description: SHOT_TEMPLATES[shot](ind.en),
      });
    }
  }
  return out;
}

export const HERO_IMAGE_REFS: HeroImageRef[] = generateHeroImageRefs();

export function heroRefsForIndustry(industryId: string): HeroImageRef[] {
  return HERO_IMAGE_REFS.filter((r) => r.industryId === industryId);
}

export function getHeroRef(id: string): HeroImageRef | undefined {
  return HERO_IMAGE_REFS.find((r) => r.id === id);
}
