import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabase/admin";
import { getClientIp } from "../../../lib/credits/identity";

interface SignupBody {
  email?: string;
  password?: string;
  fingerprint?: string;
  firstName?: string;
  lastName?: string;
  address?: string;
  interiorNumber?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  phone?: string;
}

// Creates the account server-side (so we can seed design_credits correctly)
// and auto-confirms the email — this product has no separate email
// verification step today. The client signs in immediately after with
// supabase.auth.signInWithPassword using the same credentials. Also
// creates the customer's `profiles` row in the same request — the signup
// form collects full contact info up front (not just email/password), see
// migration_007_customer_profiles.sql for why that's a separate table
// from `orders`' own per-order shipping fields.
export async function POST(req: NextRequest) {
  const {
    email, password, fingerprint,
    firstName, lastName, address, interiorNumber, city, state, postalCode, phone,
  } = (await req.json()) as SignupBody;

  if (!email || !password || password.length < 8) {
    return NextResponse.json(
      { error: "Email and a password of at least 8 characters are required" },
      { status: 400 }
    );
  }
  if (!firstName || !lastName || !address || !city || !state || !phone) {
    return NextResponse.json(
      { error: "Faltan datos del perfil (nombre, apellido, dirección, ciudad, estado o teléfono)" },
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

  const { error: profileError } = await supabaseAdmin.from("profiles").insert({
    id: data.user.id,
    first_name: firstName,
    last_name: lastName,
    address,
    interior_number: interiorNumber || null,
    city,
    state,
    postal_code: postalCode || null,
    phone,
  });
  // Logged, not fatal — same lenient pattern as the design_credits seed
  // right below: the account itself is already created at this point, and
  // failing the whole signup over a secondary insert would strand the
  // customer with a working login but no way to retry just the profile.
  if (profileError) console.error("profiles insert error:", profileError.message);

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
