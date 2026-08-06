import { NextResponse } from "next/server";
import { isAdminSession } from "../../../lib/admin/auth";

// Lets the dashboard ask "is the signed-in user an admin?" without the
// browser ever seeing the allowlist. Deliberately session-only (no
// x-admin-key): this answers a question about the logged-in user, and
// accepting the shared secret here would let anyone holding it flip the UI
// into admin mode.
export async function GET() {
  return NextResponse.json({ isAdmin: await isAdminSession() });
}
