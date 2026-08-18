// ── Credit + abuse guard ──────────────────────────────────────────────────
// Single entry point the generation route calls before touching OpenAI.
// Every branch (blocked or allowed) is expected to be logged by the caller
// via logAttempt so generation_attempts always reflects what really
// happened — this file only decides, it doesn't call OpenAI or render
// anything.
//
// Billing unit: "designId" is a uuid the client mints once per full
// front+back design attempt (see page.tsx) and sends on both the initial
// front call and the follow-up back call. 1 credit buys the whole
// designId, not each individual side — the second call for the same
// designId is let through without spending anything, as long as the first
// one already succeeded. Clicking "Regenerar" mints a brand new designId,
// so it's billed again. This is enforced server-side by checking
// generation_attempts, never trusted from the client.

import { NextRequest } from "next/server";
import { supabaseAdmin } from "../supabase/admin";
import { resolveIdentity, CallerIdentity } from "./identity";

export type CreditType = "free_anon" | "free" | "paid";
export type Outcome = "success" | "blocked_no_credit" | "rate_limited" | "error";

// Adjust freely — these are defaults, not contractual. Loosen the IP limit
// relative to the fingerprint one since many real users can share an IP
// (offices, mobile carriers, NAT).
const RATE_LIMITS = {
  fingerprint: { max: 3, windowMinutes: 10 },
  ip: { max: 8, windowMinutes: 60 },
  user: { max: 30, windowMinutes: 24 * 60 },
};

// Lets the business owner (or anyone else testing the app) generate
// unlimited real designs from a known IP — skips BOTH the rate limit and
// the anonymous free-design cap entirely, never touches
// generation_attempts for the check. Comma-separated in .env.local;
// `::1`/`127.0.0.1` cover local dev out of the box. Add a real public IP
// here for the same bypass once deployed. This is an allowlist, not a
// login-gated admin role — anyone whose traffic matches gets unlimited
// free real OpenAI calls, so keep this list to IPs you actually trust.
//
// The matching fingerprint bypass (ADMIN_BYPASS_FINGERPRINTS) was removed:
// a fingerprint is just a string the browser sends, so the bypass value
// travelled in every request from the owner's own machine. Anyone who saw
// it once — a shared screen, a proxy log, devtools — got unlimited paid
// OpenAI generation, with no way to notice. An IP can at least not be
// typed in by the caller.
// Node/Next report local IPv4 connections as "::ffff:127.0.0.1" (the
// IPv4-mapped IPv6 form) at least as often as plain "127.0.0.1" — strip
// that prefix so either spelling in the env var matches the same entry.
const stripV4Mapped = (ip: string) => ip.replace(/^::ffff:/, "");

const ADMIN_BYPASS_IPS = (process.env.ADMIN_BYPASS_IPS || "")
  .split(",").map((s) => stripV4Mapped(s.trim())).filter(Boolean);

function isAdminBypass(identity: CallerIdentity): boolean {
  return !!identity.ip && ADMIN_BYPASS_IPS.includes(stripV4Mapped(identity.ip));
}

export interface GenerationMeta {
  industry?: string;
  side?: string;
  designId: string;
}

export type GuardResult =
  | {
      blocked: false;
      identity: CallerIdentity;
      creditType: CreditType | "already_charged";
    }
  | {
      blocked: true;
      status: 402 | 429;
      reason: "no_credit" | "rate_limited";
      identity: CallerIdentity;
    };

async function countRecentAttempts(
  column: "fingerprint" | "ip" | "user_id",
  value: string,
  windowMinutes: number
): Promise<number> {
  const since = new Date(Date.now() - windowMinutes * 60_000).toISOString();
  const { count, error } = await supabaseAdmin
    .from("generation_attempts")
    .select("id", { count: "exact", head: true })
    .eq(column, value)
    .eq("outcome", "success")
    .gte("created_at", since);
  if (error) {
    console.error("countRecentAttempts error:", error.message);
    return 0; // fail open on our own infra error, not the user's fault
  }
  return count ?? 0;
}

async function isRateLimited(identity: CallerIdentity): Promise<boolean> {
  const checks: Promise<boolean>[] = [];
  if (identity.fingerprint) {
    checks.push(
      countRecentAttempts(
        "fingerprint",
        identity.fingerprint,
        RATE_LIMITS.fingerprint.windowMinutes
      ).then((n) => n >= RATE_LIMITS.fingerprint.max)
    );
  }
  if (identity.ip && identity.ip !== "unknown") {
    checks.push(
      countRecentAttempts("ip", identity.ip, RATE_LIMITS.ip.windowMinutes).then(
        (n) => n >= RATE_LIMITS.ip.max
      )
    );
  }
  if (identity.userId) {
    checks.push(
      countRecentAttempts(
        "user_id",
        identity.userId,
        RATE_LIMITS.user.windowMinutes
      ).then((n) => n >= RATE_LIMITS.user.max)
    );
  }
  const results = await Promise.all(checks);
  return results.some(Boolean);
}

/** Anonymous visitors get exactly one free design, tracked by fingerprint OR ip. */
async function hasUsedAnonFree(identity: CallerIdentity): Promise<boolean> {
  const orParts: string[] = [];
  if (identity.fingerprint) orParts.push(`fingerprint.eq.${identity.fingerprint}`);
  if (identity.ip && identity.ip !== "unknown") orParts.push(`ip.eq.${identity.ip}`);
  if (orParts.length === 0) return false; // no signal at all — let it through once

  const { count, error } = await supabaseAdmin
    .from("generation_attempts")
    .select("id", { count: "exact", head: true })
    .is("user_id", null)
    .eq("outcome", "success")
    .eq("credit_type_used", "free_anon")
    .or(orParts.join(","));
  if (error) {
    console.error("hasUsedAnonFree error:", error.message);
    return false;
  }
  return (count ?? 0) > 0;
}

/**
 * True if this exact designId already has a successful generation on record
 * — i.e. this call is the "back" half of a design whose "front" half (or
 * vice versa) already paid for the pair.
 */
export async function isDesignAlreadyCharged(designId: string): Promise<boolean> {
  const { count, error } = await supabaseAdmin
    .from("generation_attempts")
    .select("id", { count: "exact", head: true })
    .eq("generation_session_id", designId)
    .eq("outcome", "success");
  if (error) {
    console.error("isDesignAlreadyCharged error:", error.message);
    return false;
  }
  return (count ?? 0) > 0;
}

/**
 * Finalize (the print-ready render) doesn't spend a second credit — it
 * rides on the designId already charged by /propose. Without this check,
 * anyone holding a valid designId could call /finalize in a loop and get
 * unlimited free OpenAI image generations. side:"final" marks it done.
 */
export async function isDesignAlreadyFinalized(designId: string): Promise<boolean> {
  const { count, error } = await supabaseAdmin
    .from("generation_attempts")
    .select("id", { count: "exact", head: true })
    .eq("generation_session_id", designId)
    .eq("side", "final")
    .eq("outcome", "success");
  if (error) {
    console.error("isDesignAlreadyFinalized error:", error.message);
    return false;
  }
  return (count ?? 0) > 0;
}

/** Atomically spends a free-or-paid credit for a logged-in user. */
async function consumeAccountCredit(userId: string): Promise<CreditType | null> {
  const { data, error } = await supabaseAdmin.rpc("consume_design_credit", {
    p_user_id: userId,
  });
  if (error) {
    console.error("consume_design_credit error:", error.message);
    return null;
  }
  return (data as CreditType | null) ?? null;
}

export async function refundCredit(userId: string, creditType: CreditType) {
  if (creditType === "free_anon") return; // nothing to refund, no row was touched
  const { error } = await supabaseAdmin.rpc("refund_design_credit", {
    p_user_id: userId,
    p_type: creditType,
  });
  if (error) console.error("refund_design_credit error:", error.message);
}

export async function logAttempt(
  identity: CallerIdentity,
  outcome: Outcome,
  creditType: CreditType | "already_charged" | "none",
  meta: Partial<GenerationMeta> & { errorMessage?: string }
) {
  const { error } = await supabaseAdmin.from("generation_attempts").insert({
    user_id: identity.userId,
    fingerprint: identity.fingerprint,
    ip: identity.ip,
    outcome,
    credit_type_used: creditType === "already_charged" ? "none" : creditType,
    generation_session_id: meta.designId,
    industry: meta.industry ?? null,
    side: meta.side ?? null,
    error_message: meta.errorMessage ?? null,
  });
  if (error) console.error("logAttempt error:", error.message);
}

export async function guardAndConsume(
  req: NextRequest,
  bodyFingerprint: string | null | undefined,
  meta: GenerationMeta
): Promise<GuardResult> {
  const identity = await resolveIdentity(req, bodyFingerprint);

  if (isAdminBypass(identity)) {
    return { blocked: false, identity, creditType: "free_anon" };
  }

  if (await isRateLimited(identity)) {
    await logAttempt(identity, "rate_limited", "none", meta);
    return { blocked: true, status: 429, reason: "rate_limited", identity };
  }

  // The other side of a design that already paid for itself rides free.
  if (await isDesignAlreadyCharged(meta.designId)) {
    return { blocked: false, identity, creditType: "already_charged" };
  }

  if (identity.userId) {
    const creditType = await consumeAccountCredit(identity.userId);
    if (!creditType) {
      await logAttempt(identity, "blocked_no_credit", "none", meta);
      return { blocked: true, status: 402, reason: "no_credit", identity };
    }
    return { blocked: false, identity, creditType };
  }

  // Anonymous — exactly one free design (by fingerprint OR ip), so the
  // exploration step stays a real lead magnet without letting someone spam
  // unlimited paid OpenAI calls for free. Past the first one, they need an
  // account (see handleBlocked in page.tsx, which opens the signup modal)
  // to buy more design credits — this does NOT gate checkout/payment at
  // all, only repeated generation.
  if (await hasUsedAnonFree(identity)) {
    await logAttempt(identity, "blocked_no_credit", "none", meta);
    return { blocked: true, status: 402, reason: "no_credit", identity };
  }
  return { blocked: false, identity, creditType: "free_anon" };
}
