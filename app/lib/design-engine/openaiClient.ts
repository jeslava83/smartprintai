// ── Design Engine — OpenAI client helpers ───────────────────────────────
// Thin wrappers around the OpenAI HTTP API. Kept separate from the stage
// logic so the rest of the engine never touches fetch()/auth directly.

import { logApiCost } from "../credits/costContext";
import {
  estimateChatCost,
  estimateImageCost,
  estimateComparisonImageCost,
  estimateFinalProposalsCost,
  estimateFinalRenderCost,
} from "../credits/pricing";
import type { DesignConcept } from "./conceptTypes";

const OPENAI_URL = "https://api.openai.com/v1";

// Model names drift over time — these are read from env so you can bump
// them without a code change. Verify current names/pricing at
// https://developers.openai.com/api/docs/models before going live.
const TEXT_MODEL = process.env.OPENAI_TEXT_MODEL || "gpt-4o-mini";
const VISION_MODEL = process.env.OPENAI_VISION_MODEL || "gpt-4o";
// Model used for the combined "3 concepts + JSON" call via the Responses
// API — needs to support both the built-in image_generation tool and
// Structured Outputs (text.format json_schema) in the same turn. Verify
// against https://platform.openai.com/docs/guides/tools-image-generation
// before going live; this is the right shape as of when this was written,
// but tool/model names on OpenAI's side move fast.
const CONCEPT_MODEL = process.env.OPENAI_CONCEPT_MODEL || "gpt-4.1";

function authHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
  };
}

/** Ask a text model for a JSON object back (used for stages 1, 2). */
export async function chatJSON<T = unknown>(
  system: string,
  user: string,
  model: string = TEXT_MODEL
): Promise<T> {
  const start = Date.now();
  const res = await fetch(`${OPENAI_URL}/chat/completions`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
    }),
  });
  const data = await res.json();
  const usage = data.usage || {};
  logApiCost({
    stage: "analysis",
    model,
    inputTokens: usage.prompt_tokens,
    outputTokens: usage.completion_tokens,
    estimatedCostUsd: estimateChatCost(model, usage.prompt_tokens || 0, usage.completion_tokens || 0),
    latencyMs: Date.now() - start,
  }).catch(() => {});
  if (!res.ok) throw new Error(data.error?.message || "OpenAI chat error");
  const raw = data.choices?.[0]?.message?.content;
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error(`Model did not return valid JSON: ${String(raw).slice(0, 200)}`);
  }
}

/** Stage 8 — generate the actual card image. */
export async function generateCardImage(
  prompt: string,
  quality: "low" | "medium" | "high" = "high"
): Promise<string> {
  const start = Date.now();
  const res = await fetch(`${OPENAI_URL}/images/generations`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      model: "gpt-image-2",
      prompt,
      n: 1,
      size: "1792x1024", // ≈1.75:1, closest 16px-aligned match to a 3.5x2in card
      quality,
      background: "opaque",
    }),
  });
  const data = await res.json();
  logApiCost({
    stage: "image",
    model: "gpt-image-2",
    estimatedCostUsd: estimateImageCost(quality),
    latencyMs: Date.now() - start,
  }).catch(() => {});
  if (!res.ok) throw new Error(data.error?.message || "OpenAI image error");
  const url = data.data?.[0]?.url;
  const b64 = data.data?.[0]?.b64_json;
  const imageUrl = url || (b64 ? `data:image/png;base64,${b64}` : null);
  if (!imageUrl) throw new Error("No image returned");
  return imageUrl;
}

/** Stage 9 — ask a vision-capable model to grade the generated image. */
export async function visionScoreJSON<T = unknown>(
  system: string,
  user: string,
  imageUrl: string,
  model: string = VISION_MODEL
): Promise<T> {
  const start = Date.now();
  const res = await fetch(`${OPENAI_URL}/chat/completions`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system },
        {
          role: "user",
          content: [
            { type: "text", text: user },
            { type: "image_url", image_url: { url: imageUrl } },
          ],
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
    }),
  });
  const data = await res.json();
  const usage = data.usage || {};
  logApiCost({
    stage: "vision",
    model,
    inputTokens: usage.prompt_tokens,
    outputTokens: usage.completion_tokens,
    estimatedCostUsd: estimateChatCost(model, usage.prompt_tokens || 0, usage.completion_tokens || 0),
    latencyMs: Date.now() - start,
  }).catch(() => {});
  if (!res.ok) throw new Error(data.error?.message || "OpenAI vision error");
  const raw = data.choices?.[0]?.message?.content;
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error(`Evaluator did not return valid JSON: ${String(raw).slice(0, 200)}`);
  }
}

/**
 * Single-call "3 concepts" generation via the Responses API: the model
 * invokes the built-in image_generation tool (producing one comparison
 * image with all 3 concepts, front+back each) and, in the same response,
 * returns Structured-Outputs JSON describing each concept — exactly the
 * "una sola llamada" flow from the architecture doc. One HTTP request from
 * this server, whatever OpenAI does internally to fulfil it.
 */
export async function generateConceptsCall(
  systemPrompt: string,
  userPrompt: string,
  jsonSchema: object,
  quality: "low" | "medium" | "high" = "high"
): Promise<{ imageBase64: string; concepts: DesignConcept[] }> {
  const start = Date.now();
  const res = await fetch(`${OPENAI_URL}/responses`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      model: CONCEPT_MODEL,
      input: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      tools: [{ type: "image_generation", size: "1792x1024", quality }],
      // Forced, not "auto". With a strict json_schema text format in the
      // same turn, the model will otherwise satisfy the request by
      // returning only the JSON and never invoking the image tool — which
      // surfaced as "No comparison image returned by the concepts call"
      // (a 200 OK with no image_generation_call in output).
      tool_choice: { type: "image_generation" },
      text: {
        format: {
          type: "json_schema",
          name: "design_concepts",
          schema: jsonSchema,
          strict: true,
        },
      },
    }),
  });
  const data = await res.json();
  const usage = data.usage || {};
  const inputTokens = usage.input_tokens ?? usage.prompt_tokens ?? 0;
  const outputTokens = usage.output_tokens ?? usage.completion_tokens ?? 0;
  logApiCost({
    stage: "concept",
    model: CONCEPT_MODEL,
    inputTokens,
    outputTokens,
    estimatedCostUsd:
      estimateChatCost(CONCEPT_MODEL, inputTokens, outputTokens) + estimateComparisonImageCost(quality),
    latencyMs: Date.now() - start,
  }).catch(() => {});

  if (!res.ok) throw new Error(data.error?.message || "OpenAI concepts error");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const output: any[] = data.output || [];
  const imageItem = output.find((o) => o.type === "image_generation_call");
  const imageBase64 = imageItem?.result;
  if (!imageBase64) {
    // Report what the model actually did instead — a bare "no image" is
    // undebuggable without spending another real call to reproduce it.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const kinds = output.map((o: any) => o.type).join(", ") || "(empty output)";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const refusal = output.find((o: any) => o.type === "message")?.content
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ?.find((c: any) => c.type === "refusal")?.refusal;
    const status = imageItem ? ` image_generation_call.status=${imageItem.status}` : "";
    throw new Error(
      `No comparison image returned by the concepts call — output items: [${kinds}]${status}` +
        (refusal ? ` — model refused: ${refusal}` : "")
    );
  }

  const messageItem = output.find((o) => o.type === "message");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const textPart = messageItem?.content?.find((c: any) => c.type === "output_text");
  const rawJson = textPart?.text ?? data.output_text;
  if (!rawJson) throw new Error("No concepts JSON returned by the concepts call");

  let parsed: { concepts: DesignConcept[] };
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error(`Concepts JSON was not valid: ${String(rawJson).slice(0, 200)}`);
  }
  if (!parsed.concepts || parsed.concepts.length !== 3) {
    throw new Error("Expected exactly 3 concepts back from OpenAI");
  }

  return { imageBase64, concepts: parsed.concepts };
}

/**
 * Finalize, single call: instead of rendering just one front+back pair via
 * 2 direct images/generations calls, this asks the Responses API (same
 * image_generation tool as generateConceptsCall) for 3 finished, print-ready
 * proposals — front+back each — in one HTTP round trip. The system/user
 * prompts (finalPrompt.ts) instruct the model to invoke the tool exactly 6
 * times in a fixed order (P1-front, P1-back, P2-front, P2-back, P3-front,
 * P3-back), which is how the 6 returned images get paired back up here.
 */
export async function generateFinalProposalsCall(
  systemPrompt: string,
  userPrompt: string,
  quality: "low" | "medium" | "high" = "high"
): Promise<{ front: string; back: string }[]> {
  const start = Date.now();
  const res = await fetch(`${OPENAI_URL}/responses`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      model: CONCEPT_MODEL,
      input: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      tools: [{ type: "image_generation", size: "1792x1024", quality }],
    }),
  });
  const data = await res.json();
  const usage = data.usage || {};
  const inputTokens = usage.input_tokens ?? usage.prompt_tokens ?? 0;
  const outputTokens = usage.output_tokens ?? usage.completion_tokens ?? 0;
  logApiCost({
    stage: "final",
    model: CONCEPT_MODEL,
    inputTokens,
    outputTokens,
    estimatedCostUsd:
      estimateChatCost(CONCEPT_MODEL, inputTokens, outputTokens) + estimateFinalProposalsCost(quality),
    latencyMs: Date.now() - start,
  }).catch(() => {});

  if (!res.ok) throw new Error(data.error?.message || "OpenAI final proposals error");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const output: any[] = data.output || [];
  const images = output
    .filter((o) => o.type === "image_generation_call")
    .map((o) => o.result as string | undefined);

  if (images.length !== 6 || images.some((img) => !img)) {
    throw new Error(`Expected 6 images (3 proposals x front/back) but got ${images.length}`);
  }

  const proposals: { front: string; back: string }[] = [];
  for (let i = 0; i < 3; i++) {
    proposals.push({ front: images[i * 2] as string, back: images[i * 2 + 1] as string });
  }
  return proposals;
}

/**
 * Single final render: same shape as generateFinalProposalsCall but asks
 * for exactly 2 images (front, back) of the one concept the customer
 * already picked, instead of 6 images across 3 divergent proposals. Used
 * after payment — see finalPrompt.ts's FINAL_RENDER_* prompts.
 */
/**
 * Renders one side of the card. Split out so front and back can run at the
 * same time: asking one call to produce both made the model draw them in
 * sequence, and two high-quality renders back to back is what pushed the
 * post-payment wait to 4-5 minutes.
 *
 * Splitting is safe here precisely because this is a *copy* job — both sides
 * are reproduced from the same approved reference image, so coherence comes
 * from that reference rather than from the two renders sharing a
 * conversation. It would not be safe for the creative concept pass.
 */
/**
 * Starts one side rendering as an OpenAI *background* job and returns the
 * response id immediately.
 *
 * Waiting for the render inside the request was the problem: it takes ~110s,
 * and Vercel's Hobby plan kills any function at 60s, so the customer would
 * pay and the design would silently never attach. Background mode makes this
 * call return in well under a second; the images are collected later by
 * collectRenderedSide().
 */
async function startOneSideRender(
  systemPrompt: string,
  userPrompt: string,
  side: "front" | "back",
  quality: "low" | "medium" | "high",
  referenceImageUrl?: string | null
): Promise<string> {
  const sideInstruction =
    side === "front"
      ? "\n\nGENERA AHORA ÚNICAMENTE EL FRENTE de la opción elegida. Una sola imagen. No generes el reverso."
      : "\n\nGENERA AHORA ÚNICAMENTE EL REVERSO de la opción elegida. Una sola imagen. No generes el frente.";
  const text = userPrompt + sideInstruction;
  const userContent = referenceImageUrl
    ? [
        { type: "input_text", text },
        { type: "input_image", image_url: referenceImageUrl },
      ]
    : text;

  const res = await fetch(`${OPENAI_URL}/responses`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      model: CONCEPT_MODEL,
      background: true,
      input: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
      tools: [{ type: "image_generation", size: "1792x1024", quality }],
      tool_choice: { type: "image_generation" },
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.id) {
    throw new Error(data.error?.message || `Could not start the ${side} render`);
  }
  return data.id as string;
}

/** Kicks off both sides at once. Returns their job ids, not images. */
export async function startFinalRender(
  systemPrompt: string,
  userPrompt: string,
  quality: "low" | "medium" | "high" = "high",
  referenceImageUrl?: string | null
): Promise<{ frontId: string; backId: string }> {
  const [frontId, backId] = await Promise.all([
    startOneSideRender(systemPrompt, userPrompt, "front", quality, referenceImageUrl),
    startOneSideRender(systemPrompt, userPrompt, "back", quality, referenceImageUrl),
  ]);
  return { frontId, backId };
}

export type RenderJobState =
  | { state: "pending" }
  | { state: "failed"; message: string }
  | { state: "done"; imageBase64: string };

/**
 * Checks one background job. Costs are logged here, on completion, since
 * that's the only point where usage is known.
 */
export async function collectRenderedSide(
  responseId: string,
  quality: "low" | "medium" | "high" = "high"
): Promise<RenderJobState> {
  const res = await fetch(`${OPENAI_URL}/responses/${responseId}`, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok) return { state: "failed", message: data.error?.message || "OpenAI error" };

  if (data.status === "queued" || data.status === "in_progress") return { state: "pending" };
  if (data.status !== "completed") {
    return { state: "failed", message: data.error?.message || `Render ${data.status}` };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const output: any[] = data.output || [];
  const image = output.find((o) => o.type === "image_generation_call")?.result as string | undefined;
  if (!image) return { state: "failed", message: "Completed with no image" };

  const usage = data.usage || {};
  const inputTokens = usage.input_tokens ?? 0;
  const outputTokens = usage.output_tokens ?? 0;
  logApiCost({
    stage: "final",
    model: CONCEPT_MODEL,
    inputTokens,
    outputTokens,
    // Background jobs aren't timed by us — the wall clock of this poll would
    // be meaningless — so the real duration comes from OpenAI's own stamps.
    latencyMs:
      data.completed_at && data.created_at ? (data.completed_at - data.created_at) * 1000 : 0,
    // Half the pair's image cost — this is one of the two sides.
    estimatedCostUsd:
      estimateChatCost(CONCEPT_MODEL, inputTokens, outputTokens) + estimateFinalRenderCost(quality) / 2,
  }).catch(() => {});

  return { state: "done", imageBase64: image };
}
