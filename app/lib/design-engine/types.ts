// ── Design Engine — shared types ────────────────────────────────────────

export type ArtDirection = string; // see content/artDirections.ts — 56 named styles

// ── INPUT (stage 0) ──────────────────────────────────────────────────────
export interface DesignInput {
  name: string;
  company: string;
  industry: string;
  services: string;
  logoUrl?: string;          // not yet fed into generation as a reference image — see README
  colors?: string;
  socials?: string;
  preferredStyle?: ArtDirection;
  side: "front" | "back";
  phone?: string;
  email?: string;
  website?: string;
  lang?: "es" | "en"; // which language pool to pull CTA phrases from — defaults to "es"
}

// ── STAGE 1 ──────────────────────────────────────────────────────────────
export interface BrandPersonality {
  premiumLevel: "budget" | "mid" | "premium" | "luxury";
  clientType: string;
  market: string;
  competitionLevel: "low" | "medium" | "high";
  traits: string[];
}

// ── STAGE 2 ──────────────────────────────────────────────────────────────
export interface ColorPalette { primary: string; secondary: string; accent: string; neutral: string; }
export interface Typography { primary: string; secondary: string; }

export interface StyleSelection {
  palette: ColorPalette;
  typography: Typography;
  composition: string;
  photographyStyle: string;
  graphicStyle: string;
  visualHierarchy: string[];
}

// ── STAGE 6 ──────────────────────────────────────────────────────────────
export interface CreativeBrief {
  objective: string;
  clientType: string;
  emotion: string;
  palette: ColorPalette;
  typography: Typography;
  style: ArtDirection;
  composition: string;
  layoutInstruction: string;
  textures: string;
  iconography: string;
  lighting: string;
  detailLevel: string;
  visualHierarchy: string[];
  cta: string;
  ctaId: string;
  layoutId: string;
  heroImageHint: string;
  rules: string[];
  forbidden: string[];
  input: DesignInput;
}

// ── STAGE 9 ──────────────────────────────────────────────────────────────
export interface EvaluationScore {
  logo: number;
  hierarchy: number;
  typography: number;
  contrast: number;
  color: number;
  balance: number;
  originality: number;
  legibility: number;
  branding: number;
  professionalism: number;
  total: number;
  notes?: string;
}

// ── STAGE 11 ─────────────────────────────────────────────────────────────
export interface GenerationRecord {
  id: string;
  timestamp: number;
  industry: string;
  side: "front" | "back";
  style: ArtDirection;
  paletteSignature: string;
  typographySignature: string;
  compositionSignature: string;
  ctaSignature: string;
  layoutSignature: string;
  prompt: string;
  imageUrl: string;
  score: EvaluationScore;
  attempt: number;
  belowThreshold: boolean;
  userChoice: "pending" | "selected" | "regenerated";
  generationTimeMs: number;
}

// ── STAGE 12 ─────────────────────────────────────────────────────────────
export interface IndustryProfile {
  industry: string;
  sampleCount: number;
  weights: {
    palette: Record<string, number>;
    typography: Record<string, number>;
    composition: Record<string, number>;
    style: Record<string, number>;
    cta: Record<string, number>;
    layout: Record<string, number>;
  };
  bestAvgScore: number;
}
