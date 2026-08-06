import { NextResponse } from "next/server";
import { getSessionUserId } from "../../lib/supabase/server";
import { supabaseAdmin } from "../../lib/supabase/admin";

// "Mi Cuenta" reads this to show who's logged in beyond just their email.
// Requires a real session — profiles are never exposed by user id/lookup,
// only "my own", same pattern as GET /api/orders.
export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });
  }

  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.error("profile GET error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ profile: data });
}
