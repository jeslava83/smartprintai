// ── Supabase Auth — browser client ──────────────────────────────────────
// Used by the signup/login modal in app/page.tsx. Only ever touches the
// anon key — never the service-role key, which stays server-only.

import { createBrowserClient } from "@supabase/ssr";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

let client: ReturnType<typeof createBrowserClient> | null = null;

/**
 * Returns null (instead of throwing) when NEXT_PUBLIC_SUPABASE_ANON_KEY
 * hasn't been configured yet — lets the rest of the app keep working (the
 * free anonymous design still needs no auth) while Supabase Auth setup is
 * still pending. Callers must check for null.
 */
export function getSupabaseBrowserClient() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  if (!client) {
    client = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return client;
}
