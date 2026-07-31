import { NextResponse } from "next/server";
import { getSessionUserId } from "../../../lib/supabase/server";
import { supabaseAdmin } from "../../../lib/supabase/admin";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ loggedIn: false, free: 0, paid: 0, totalGenerated: 0 });
  }

  const { data, error } = await supabaseAdmin
    .from("design_credits")
    .select("free_designs_remaining, paid_designs_remaining, total_designs_generated")
    .eq("user_id", userId)
    .single();

  if (error || !data) {
    // No row yet (new account, no purchase/free-credit seed applied) — zeros.
    return NextResponse.json({ loggedIn: true, free: 0, paid: 0, totalGenerated: 0 });
  }

  return NextResponse.json({
    loggedIn: true,
    free: data.free_designs_remaining,
    paid: data.paid_designs_remaining,
    totalGenerated: data.total_designs_generated,
  });
}
