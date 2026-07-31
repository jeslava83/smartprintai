// ── Concept-based generation — types ─────────────────────────────────────
// Matches the JSON shape from SmartPrint_AI_OpenAI_Claude_Architecture.pdf.
// Kept separate from types.ts (the older 12-stage pipeline's types) since
// this is a different generation strategy, not an extension of it.

export interface ConceptInput {
  company: string;
  name?: string;
  phone?: string;
  email?: string;
  website?: string;
  industry: string;
  services: string;
  logoUrl?: string | null;
  specialInstructions?: string;
  lang?: "es" | "en";
  /** User explicitly asked for the design's own text (services, taglines) in
   * English regardless of what language the form itself was filled in. */
  forceEnglishDesign?: boolean;
}

export interface DesignConcept {
  concepto: number;
  style: string;
  colors: string[];
  fonts: { title: string; body: string };
  layout: { logo: string; phone: string; services: string };
  background: string;
  accent: string;
}

export interface ProposeResult {
  comparisonImageUrl: string; // one image showing all 3 concepts, front+back
  concepts: DesignConcept[]; // exactly 3
}

export interface FinalRenderResult {
  frontImageUrl: string;
  backImageUrl: string;
}

export interface FinalProposal {
  frontImageUrl: string;
  backImageUrl: string;
  pdfUrl: string;
}
