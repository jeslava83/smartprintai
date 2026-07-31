// ── Design Engine — Stages 10 & 11 ──────────────────────────────────────

import type { CreativeBrief, GenerationRecord } from "./types";
import { buildMasterPrompt } from "./masterPrompt";
import { generateCard, evaluateCard } from "./generateAndEvaluate";
import { saveGenerationRecord } from "./knowledgeBase";

const QUALITY_BAR = 90;

// Set to 1 per your call: no automatic regeneration loop. Every generation
// still gets graded (stage 9) and persisted (stage 11) with a
// `belowThreshold` flag so the frontend can warn the user, but we do NOT
// silently burn extra gpt-image-2 + vision calls trying to clear 90 on our
// own. The existing "Regenerar" button in the UI is the manual version of
// stage 10 — each click there is one more attempt, and stage 12 records
// it as a negative signal for that industry's learned weights.
// Bump this constant later if you want real auto-retry; the loop below
// already supports it.
const MAX_ATTEMPTS = 1;

export async function runDesignPipeline(
  brief: CreativeBrief,
  side: "front" | "back",
  quality: "low" | "medium" | "high" = "high",
  recordId?: string
): Promise<GenerationRecord> {
  const prompt = buildMasterPrompt(brief, side);
  let best: GenerationRecord | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const start = Date.now();
    const imageUrl = await generateCard(prompt, quality);
    const score = await evaluateCard(imageUrl);
    const generationTimeMs = Date.now() - start;

    const record: GenerationRecord = {
      id: recordId || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now(),
      industry: brief.input.industry,
      side,
      style: brief.style,
      paletteSignature: `${brief.palette.primary}-${brief.palette.accent}`,
      typographySignature: `${brief.typography.primary}+${brief.typography.secondary}`,
      compositionSignature: brief.composition,
      ctaSignature: brief.ctaId,
      layoutSignature: brief.layoutId,
      prompt,
      imageUrl,
      score,
      attempt,
      belowThreshold: score.total < QUALITY_BAR,
      userChoice: "pending",
      generationTimeMs,
    };

    if (!best || score.total > best.score.total) best = record;
    if (score.total >= QUALITY_BAR) break;
  }

  await saveGenerationRecord(best as GenerationRecord);
  return best as GenerationRecord;
}
