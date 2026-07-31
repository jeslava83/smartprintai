// ── Supabase — privileged service-role client ───────────────────────────
// For server-only code that must read/write across all users (credit
// ledger, abuse log, cost log, admin reporting). Never expose this key or
// this client to the browser.

import { createClient } from "@supabase/supabase-js";

export const supabaseAdmin = createClient(
  process.env.SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || ""
);
