// ── Per-request cost logging context ─────────────────────────────────────
// openaiClient.ts logs a row to api_cost_log after every single call to
// OpenAI (analysis, image, vision), but it's several layers away from the
// route handler that knows which user/session made the request. Threading
// generationSessionId/userId through every function signature in the
// design-engine pipeline would touch a lot of unrelated files, so instead
// we carry that context implicitly via AsyncLocalStorage — safe under
// concurrent requests in the same Node process, unlike a module-level
// mutable variable.

import { AsyncLocalStorage } from "node:async_hooks";
import { supabaseAdmin } from "../supabase/admin";

export interface CostContext {
  designId: string;
  userId: string | null;
}

const storage = new AsyncLocalStorage<CostContext>();

export function runWithCostContext<T>(ctx: CostContext, fn: () => Promise<T>): Promise<T> {
  return storage.run(ctx, fn);
}

export async function logApiCost(entry: {
  stage: "analysis" | "image" | "vision" | "concept" | "final";
  model: string;
  inputTokens?: number;
  outputTokens?: number;
  estimatedCostUsd: number;
  latencyMs: number;
}) {
  const ctx = storage.getStore();
  const { error } = await supabaseAdmin.from("api_cost_log").insert({
    user_id: ctx?.userId ?? null,
    generation_session_id: ctx?.designId ?? null,
    stage: entry.stage,
    model: entry.model,
    input_tokens: entry.inputTokens ?? null,
    output_tokens: entry.outputTokens ?? null,
    estimated_cost_usd: entry.estimatedCostUsd,
    latency_ms: entry.latencyMs,
  });
  if (error) console.error("logApiCost error:", error.message);
}
