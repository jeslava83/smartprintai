import { NextResponse } from "next/server";
import { isAdminSession } from "../../../lib/admin/auth";

// Lets the dashboard ask "is the signed-in user an admin?" without the
// browser ever seeing the allowlist. Session-only, like every other admin
// route now — this answers a question about the logged-in user.
export async function GET() {
  return NextResponse.json({ isAdmin: await isAdminSession() });
}
