// ── Caller identity resolution ───────────────────────────────────────────
// Every generation request is tagged with as much identity signal as we can
// get: the logged-in user (if any), a client-computed browser fingerprint,
// and the request IP. Used for both credit accounting and abuse detection.

import { NextRequest } from "next/server";
import { getSessionUserId } from "../supabase/server";

export interface CallerIdentity {
  userId: string | null;
  fingerprint: string | null;
  ip: string;
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp;
  // Neither header is set — no proxy in front of us, which in practice
  // only happens talking straight to the dev server (a real deploy always
  // sets x-forwarded-for). Reporting loopback here is what makes
  // ADMIN_BYPASS_IPS work locally; the old "unknown" never matched an IP
  // allowlist, so local testing silently hit the 1-free-design cap.
  // Deliberately dev-only: if these headers ever went missing in
  // production, returning a bypassed IP would hand *every* visitor
  // unlimited paid OpenAI generation.
  if (process.env.NODE_ENV !== "production") return "127.0.0.1";
  return "unknown";
}

export async function resolveIdentity(
  req: NextRequest,
  bodyFingerprint: string | null | undefined
): Promise<CallerIdentity> {
  const userId = await getSessionUserId();
  const ip = getClientIp(req);
  const fingerprint =
    typeof bodyFingerprint === "string" && bodyFingerprint.trim()
      ? bodyFingerprint.trim().slice(0, 200)
      : null;
  return { userId, fingerprint, ip };
}
