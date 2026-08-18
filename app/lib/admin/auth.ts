// ── Admin authorization ──────────────────────────────────────────────────
// Replaces the old client-side "login" (a hardcoded user/password living in
// the JS bundle, readable by anyone who opened View Source). Admin status is
// now decided on the server from the caller's real Supabase session.
//
// Who counts as an admin is configured with ADMIN_EMAILS, a comma-separated
// allowlist. That keeps it a deploy-time decision with no migration and no
// extra table — and, importantly, nothing about it reaches the browser.
//
// There used to be a second door: an ADMIN_API_KEY shared secret accepted
// in an x-admin-key header, kept around for scripts and curl. It was
// removed — nothing used it once the dashboard moved to session auth, and a
// single header was enough to pull every customer's name and home address.
// A secret that grants that much and is never rotated is worth more to an
// attacker than it was ever worth to us.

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
 * Gate for every /api/admin/* route. Deliberately returns a plain boolean —
 * callers answer 401 without revealing why.
 *
 * Takes the request for signature stability across the admin routes even
 * though the session is read from cookies, not from it.
 */
export async function isAuthorizedAdmin(_req: NextRequest): Promise<boolean> {
  return isAdminSession();
}
