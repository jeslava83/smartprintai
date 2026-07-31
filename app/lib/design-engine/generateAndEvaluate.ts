// ── Design Engine — Stages 8 & 9 ────────────────────────────────────────

import { generateCardImage, visionScoreJSON } from "./openaiClient";
import type { EvaluationScore } from "./types";

const RUBRIC_SYSTEM = `You are a strict senior creative director grading a business card design.
Score each category from 0-100 based on the image shown. Be honest and critical —
a generic, cluttered, off-template, or amateur-looking design should score low even
if the text happens to be legible. Return ONLY a JSON object with these integer
fields: logo, hierarchy, typography, contrast, color, balance, originality,
legibility, branding, professionalism, and a one-sentence "notes" field naming the
single biggest weakness (or "none" if there isn't one).`;

/** Stage 8 */
export async function generateCard(prompt: string, quality: "low" | "medium" | "high"): Promise<string> {
  return generateCardImage(prompt, quality);
}

/** Stage 9 */
export async function evaluateCard(imageUrl: string): Promise<EvaluationScore> {
  const FIELDS = [
    "logo", "hierarchy", "typography", "contrast", "color",
    "balance", "originality", "legibility", "branding", "professionalism",
  ] as const;

  try {
    const raw = await visionScoreJSON<Record<(typeof FIELDS)[number], number> & { notes?: string }>(
      RUBRIC_SYSTEM,
      "Grade this business card design against the rubric.",
      imageUrl
    );
    const total = Math.round(FIELDS.reduce((sum, f) => sum + (raw[f] ?? 0), 0) / FIELDS.length);
    return { ...raw, total } as EvaluationScore;
  } catch (e) {
    console.error("evaluateCard fallback (vision call failed):", e);
    // Don't block the pipeline if grading itself fails — return a neutral
    // score so the caller still gets a usable image and a clear signal
    // (via notes) that this score isn't trustworthy.
    return {
      logo: 70, hierarchy: 70, typography: 70, contrast: 70, color: 70,
      balance: 70, originality: 70, legibility: 70, branding: 70, professionalism: 70,
      total: 70, notes: "Automatic evaluation unavailable — this score is a neutral placeholder.",
    };
  }
}
