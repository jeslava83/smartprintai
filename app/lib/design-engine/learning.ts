// ── Design Engine — Stage 12 ─────────────────────────────────────────────

import { updateGenerationChoice, adjustWeights } from "./knowledgeBase";
import type { GenerationRecord } from "./types";

export async function recordUserFeedback(
  generationId: string,
  choice: Extract<GenerationRecord["userChoice"], "selected" | "regenerated">
): Promise<GenerationRecord | null> {
  const record = await updateGenerationChoice(generationId, choice);
  if (!record) return null;

  const delta = choice === "selected" ? 1 : -1;
  await adjustWeights(
    record.industry,
    {
      paletteSignature: record.paletteSignature,
      typographySignature: record.typographySignature,
      compositionSignature: record.compositionSignature,
      style: record.style,
      ctaSignature: record.ctaSignature,
      layoutSignature: record.layoutSignature,
    },
    delta
  );
  return record;
}
