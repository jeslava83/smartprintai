// ── Admin authorization ──────────────────────────────────────────────────
// Replaces the old client-side "login" (a hardcoded user/password living in
// the JS bundle, readable by anyone who opened View Source). Admin status is
// now decided on the server from the caller's real Supabase session.
//
// Who counts as an admin is configured with ADMIN_EMAILS, a comma-separated
// allowlist. That keeps it a deploy-time decision with no migration and no
// extra table — and, importantly, nothing about it reaches the browser.
//
// The x-admin-key header is still accepted so scripts and curl can reach
// these endpoints without a browser session. It is NOT a fallback for the
// UI: the dashboard authenticates as a real user.

import { NextRequest } from "next/server";
import { createSupabaseServerClient } from "../supabase/server";

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || "")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

/** True if the signed-in user's email is on the allowlist. */
export async function isAdminSession(): Promise<boolean> {
  if (ADMIN_EMAILS.length === 0) return false;
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    const email = user?.email?.toLowerCase();
    return !!email && ADMIN_EMAILS.includes(email);
  } catch {
    return false;
  }
}

/**
 * Gate for every /api/admin/* route: a real admin session, or the shared
 * secret for non-browser callers. Deliberately returns a plain boolean —
 * callers answer 401 without revealing which check failed.
 */
export async function isAuthorizedAdmin(req: NextRequest): Promise<boolean> {
  const expected = process.env.ADMIN_API_KEY;
  const key = req.headers.get("x-admin-key");
  if (expected && key === expected) return true;
  return isAdminSession();
}
