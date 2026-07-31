// ── Supabase Auth — server-side client for Route Handlers ──────────────────
// Reads/refreshes the user's session from cookies. Used anywhere we need to
// know "who is calling this API" (credit checks, checkout, credits status).
// This is separate from the service-role client in design-engine/knowledgeBase.ts,
// which is privileged and never tied to a specific end user's session.

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component render (not a Route Handler) —
          // safe to ignore since middleware/route handlers refresh sessions.
        }
      },
    },
  });
}

/** Returns the authenticated user's id, or null if there's no valid session. */
export async function getSessionUserId(): Promise<string | null> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.id ?? null;
}
