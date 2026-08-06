// ── Cost estimation constants ────────────────────────────────────────────
// These are used to populate api_cost_log so the admin panel can show real
// accumulated spend. Model pricing drifts over time and gpt-image-2 in
// particular has no confirmed public price as of this writing — treat the
// numbers below as a launch placeholder and correct them once real spend
// data (or an OpenAI invoice) is available. Nothing downstream breaks if
// these are wrong; it only affects the $ figures shown to the admin.

export const MODEL_PRICING = {
  // USD per 1,000,000 tokens.
  "gpt-4o-mini": { inputPerM: 0.15, outputPerM: 0.6 },
  "gpt-4o": { inputPerM: 2.5, outputPerM: 10.0 },
  "gpt-4.1": { inputPerM: 2.0, outputPerM: 8.0 },
} as const;

// USD per generated image, by requested quality. gpt-image-2 pricing is
// unconfirmed — this mirrors the closest real OpenAI image model tier as a
// conservative placeholder.
export const IMAGE_PRICING: Record<string, number> = {
  low: 0.02,
  medium: 0.07,
  high: 0.15,
};

// The 3-concept comparison image (6 sub-designs — front+back x3 — composed
// into one image) is heavier than a single card render. Placeholder
// multiplier over the single-image price until real spend data is in.
export const COMPARISON_IMAGE_MULTIPLIER = 2.5;

export function estimateChatCost(
  model: string,
  inputTokens: number,
  outputTokens: number
): number {
  const rates = MODEL_PRICING[model as keyof typeof MODEL_PRICING];
  if (!rates) return 0;
  return (
    (inputTokens / 1_000_000) * rates.inputPerM +
    (outputTokens / 1_000_000) * rates.outputPerM
  );
}

export function estimateImageCost(quality: string): number {
  return IMAGE_PRICING[quality] ?? IMAGE_PRICING.high;
}

export function estimateComparisonImageCost(quality: string): number {
  return estimateImageCost(quality) * COMPARISON_IMAGE_MULTIPLIER;
}

// finalize's single call now produces 6 real, full-size images (3 final
// proposals x front/back) in one Responses API round-trip — unlike the
// comparison image above, these aren't composed into one heavier canvas,
// so the cost is a straight per-image multiple rather than a fudge factor.
export const FINAL_PROPOSALS_IMAGE_COUNT = 6;

export function estimateFinalProposalsCost(quality: string): number {
  return estimateImageCost(quality) * FINAL_PROPOSALS_IMAGE_COUNT;
}

// Single final render (front+back of the one concept the customer already
// picked), used after payment instead of the 3-proposals call above.
export const FINAL_RENDER_IMAGE_COUNT = 2;

export function estimateFinalRenderCost(quality: string): number {
  return estimateImageCost(quality) * FINAL_RENDER_IMAGE_COUNT;
}

// ── Stripe package pricing (USD) ─────────────────────────────────────────
// Placeholder margin-based pricing over the estimated cost above — see the
// plan doc for the math. Safe to change any time; nothing else in the code
// depends on these specific numbers, only on the package sizes (5/20/50)
// matching the Stripe Price IDs configured via env vars.
export const CREDIT_PACKAGES = [
  { size: 5, priceUsd: 9, envKey: "STRIPE_PRICE_5" },
  { size: 20, priceUsd: 29, envKey: "STRIPE_PRICE_20" },
  { size: 50, priceUsd: 59, envKey: "STRIPE_PRICE_50" },
] as const;

export type PackageSize = (typeof CREDIT_PACKAGES)[number]["size"];
