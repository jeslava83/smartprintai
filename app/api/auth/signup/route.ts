import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabase/admin";
import { getClientIp } from "../../../lib/credits/identity";

// Creates the account server-side (so we can seed design_credits correctly)
// and auto-confirms the email — this product has no separate email
// verification step today. The client signs in immediately after with
// supabase.auth.signInWithPassword using the same credentials.
export async function POST(req: NextRequest) {
  const { email, password, fingerprint } = (await req.json()) as {
    email?: string;
    password?: string;
    fingerprint?: string;
  };

  if (!email || !password || password.length < 8) {
    return NextResponse.json(
      { error: "Email and a password of at least 8 characters are required" },
      { status: 400 }
    );
  }

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error || !data.user) {
    return NextResponse.json(
      { error: error?.message || "Could not create account" },
      { status: 400 }
    );
  }

  const ip = getClientIp(req);
  const orParts: string[] = [];
  if (fingerprint) orParts.push(`fingerprint.eq.${fingerprint}`);
  if (ip && ip !== "unknown") orParts.push(`ip.eq.${ip}`);

  let alreadyUsedFree = false;
  if (orParts.length > 0) {
    const { count } = await supabaseAdmin
      .from("generation_attempts")
      .select("id", { count: "exact", head: true })
      .is("user_id", null)
      .eq("outcome", "success")
      .eq("credit_type_used", "free_anon")
      .or(orParts.join(","));
    alreadyUsedFree = (count ?? 0) > 0;
  }

  const { error: creditError } = await supabaseAdmin.from("design_credits").insert({
    user_id: data.user.id,
    free_designs_remaining: alreadyUsedFree ? 0 : 1,
    paid_designs_remaining: 0,
    total_designs_generated: 0,
  });
  if (creditError) console.error("design_credits seed error:", creditError.message);

  return NextResponse.json({ ok: true });
}
