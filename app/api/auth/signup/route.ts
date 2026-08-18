import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabase/admin";
import { getClientIp, sanitizeFingerprint } from "../../../lib/credits/identity";
import { sendSignupConfirmationEmail } from "../../../lib/email";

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
// and emails a confirmation link. The client does NOT sign in afterwards
// any more — the account stays unconfirmed until the customer clicks the
// link, and Supabase refuses the sign-in until then. Also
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

  // generateLink creates the account AND hands back the confirmation link
  // without sending anything itself, so we deliver it through Resend like
  // every other email this app sends.
  //
  // This replaced admin.createUser({ email_confirm: true }), which marked
  // every address confirmed on the spot. That let anyone register with
  // someone else's email — the project has "Confirm email" switched on, and
  // auto-confirming was the one thing bypassing it (verified: an
  // unconfirmed account is refused at sign-in with "Email not confirmed").
  const { data, error } = await supabaseAdmin.auth.admin.generateLink({
    type: "signup",
    email,
    password,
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
  // Sanitised for the same reason as in guard.ts: this value lands inside a
  // PostgREST filter string, where a crafted fingerprint could rewrite the
  // query that decides whether this person already spent their free design.
  const safeFingerprint = sanitizeFingerprint(fingerprint);
  if (safeFingerprint) orParts.push(`fingerprint.eq.${safeFingerprint}`);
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

  const confirmUrl = data.properties?.action_link;
  if (confirmUrl) {
    await sendSignupConfirmationEmail({ to: email, fullName: `${firstName} ${lastName}`, confirmUrl });
  } else {
    // Shouldn't happen, but an account nobody can confirm is worse than a
    // loud log: without the link the customer is stuck until an operator
    // resends it from the Supabase dashboard.
    console.error("signup: generateLink returned no action_link for", email);
  }

  // needsConfirmation tells the client not to attempt an immediate sign-in —
  // it would fail with "Email not confirmed" and look like a broken signup.
  return NextResponse.json({ ok: true, needsConfirmation: true });
}
