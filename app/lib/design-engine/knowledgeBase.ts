// ── Design Engine — Stage 11/12 persistence (Supabase/Postgres) ────────
// Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local, plus
// the two tables created by sql/schema.sql. See README.md for setup.

import { createClient } from "@supabase/supabase-js";
import type { GenerationRecord, IndustryProfile } from "./types";

const supabase = createClient(
  process.env.SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || ""
);

// ── Stage 11: raw generation metrics ────────────────────────────────────

export async function saveGenerationRecord(record: GenerationRecord): Promise<void> {
  const { error } = await supabase.from("generation_records").insert({
    id: record.id,
    created_at: new Date(record.timestamp).toISOString(),
    industry: record.industry,
    side: record.side,
    style: record.style,
    palette_signature: record.paletteSignature,
    typography_signature: record.typographySignature,
    composition_signature: record.compositionSignature,
    cta_signature: record.ctaSignature,
    layout_signature: record.layoutSignature,
    prompt: record.prompt,
    image_url: record.imageUrl,
    score: record.score,
    attempt: record.attempt,
    below_threshold: record.belowThreshold,
    user_choice: record.userChoice,
    generation_time_ms: record.generationTimeMs,
  });
  if (error) console.error("saveGenerationRecord error:", error.message);
}

export async function updateGenerationChoice(
  id: string,
  choice: GenerationRecord["userChoice"]
): Promise<GenerationRecord | null> {
  const { data, error } = await supabase
    .from("generation_records")
    .update({ user_choice: choice })
    .eq("id", id)
    .select()
    .single();
  if (error || !data) return null;
  return rowToRecord(data);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function rowToRecord(row: any): GenerationRecord {
  return {
    id: row.id,
    timestamp: new Date(row.created_at).getTime(),
    industry: row.industry,
    side: row.side,
    style: row.style,
    paletteSignature: row.palette_signature,
    typographySignature: row.typography_signature,
    compositionSignature: row.composition_signature,
    ctaSignature: row.cta_signature,
    layoutSignature: row.layout_signature,
    prompt: row.prompt,
    imageUrl: row.image_url,
    score: row.score,
    attempt: row.attempt,
    belowThreshold: row.below_threshold,
    userChoice: row.user_choice,
    generationTimeMs: row.generation_time_ms,
  };
}

// ── Stage 12: per-industry learned weights ──────────────────────────────

function emptyProfile(industry: string): IndustryProfile {
  return {
    industry,
    sampleCount: 0,
    weights: { palette: {}, typography: {}, composition: {}, style: {}, cta: {}, layout: {} },
    bestAvgScore: 0,
  };
}

export async function getIndustryProfile(industry: string): Promise<IndustryProfile> {
  const { data, error } = await supabase
    .from("industry_profiles")
    .select("*")
    .eq("industry", industry)
    .single();
  if (error || !data) return emptyProfile(industry);
  // Backfill any weight buckets that didn't exist in rows saved before this
  // upgrade (cta/layout are new) so older industries keep working.
  const weights = {
    palette: data.weights?.palette || {},
    typography: data.weights?.typography || {},
    composition: data.weights?.composition || {},
    style: data.weights?.style || {},
    cta: data.weights?.cta || {},
    layout: data.weights?.layout || {},
  };
  return {
    industry: data.industry,
    sampleCount: data.sample_count,
    weights,
    bestAvgScore: Number(data.best_avg_score),
  };
}

export async function saveIndustryProfile(profile: IndustryProfile): Promise<void> {
  const { error } = await supabase.from("industry_profiles").upsert({
    industry: profile.industry,
    sample_count: profile.sampleCount,
    weights: profile.weights,
    best_avg_score: profile.bestAvgScore,
    updated_at: new Date().toISOString(),
  });
  if (error) console.error("saveIndustryProfile error:", error.message);
}

/**
 * Stage 12 core: nudge learned weights after a user action.
 * delta > 0 reinforces the choices behind this design (user selected it).
 * delta < 0 discourages them (user hit regenerate).
 */
export async function adjustWeights(
  industry: string,
  signals: {
    paletteSignature: string;
    typographySignature: string;
    compositionSignature: string;
    style: string;
    ctaSignature: string;
    layoutSignature: string;
  },
  delta: number
): Promise<IndustryProfile> {
  const profile = await getIndustryProfile(industry);
  const bump = (bucket: Record<string, number>, key: string) => {
    bucket[key] = (bucket[key] || 0) + delta;
  };
  bump(profile.weights.palette, signals.paletteSignature);
  bump(profile.weights.typography, signals.typographySignature);
  bump(profile.weights.composition, signals.compositionSignature);
  bump(profile.weights.style, signals.style);
  bump(profile.weights.cta, signals.ctaSignature);
  bump(profile.weights.layout, signals.layoutSignature);
  profile.sampleCount += 1;
  await saveIndustryProfile(profile);
  return profile;
}

/** Pick the highest-weighted option seen so far, or the first fallback. */
export function bestOf<T extends string>(bucket: Record<string, number>, fallbackOrder: T[]): T {
  const entries = Object.entries(bucket) as [T, number][];
  if (entries.length === 0) return fallbackOrder[0];
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][1] > 0 ? entries[0][0] : fallbackOrder[0];
}
