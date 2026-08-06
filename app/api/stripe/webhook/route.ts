import { NextRequest, NextResponse } from "next/server";
import { stripe } from "../../../lib/stripe/client";
import { supabaseAdmin } from "../../../lib/supabase/admin";

// Stripe requires the raw request body to verify the signature — do not
// call req.json() anywhere in this route before constructEvent.
export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const rawBody = await req.text();

  if (!signature || !webhookSecret) {
    // Stripe isn't configured yet (see lib/stripe/client.ts) — nothing to
    // verify or process. Not an error condition worth logging noisily;
    // this only fires if someone (or Stripe) hits the endpoint before
    // STRIPE_WEBHOOK_SECRET is set.
    return NextResponse.json({ error: "Stripe webhook not configured yet", code: "stripe_not_configured" }, { status: 400 });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Invalid signature";
    console.error("stripe webhook signature error:", msg);
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as {
      id: string;
      payment_intent: string | null;
      amount_total: number | null;
      metadata: Record<string, string> | null;
    };

    const userId = session.metadata?.user_id;
    const packageSize = Number(session.metadata?.package_size);

    if (userId && packageSize) {
      // Idempotent on stripe_session_id — Stripe can retry webhook delivery.
      const { error: insertError } = await supabaseAdmin.from("credit_purchases").insert({
        user_id: userId,
        stripe_session_id: session.id,
        stripe_payment_intent_id: session.payment_intent,
        package_size: packageSize,
        amount_usd: (session.amount_total ?? 0) / 100,
        status: "completed",
      });

      // A unique-constraint violation means we've already processed this
      // session (retry) — skip granting credits a second time.
      if (!insertError) {
        const { error: rpcError } = await supabaseAdmin.rpc("add_paid_designs", {
          p_user_id: userId,
          p_amount: packageSize,
        });
        if (rpcError) console.error("add_paid_designs error:", rpcError.message);
      } else if (!insertError.message.includes("duplicate")) {
        console.error("credit_purchases insert error:", insertError.message);
      }
    }
  }

  return NextResponse.json({ received: true });
}
