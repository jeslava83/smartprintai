import { NextRequest, NextResponse } from "next/server";
import { stripe, isStripeConfigured } from "../../../../lib/stripe/client";
import { supabaseAdmin } from "../../../../lib/supabase/admin";
import { presentOrderForCustomer } from "../../../../lib/orders/redact";
import { startFinalRender } from "../../../../lib/design-engine/openaiClient";
import { FINAL_RENDER_SYSTEM_PROMPT, buildFinalRenderUserPrompt } from "../../../../lib/design-engine/finalPrompt";
import { sendOrderConfirmationEmail } from "../../../../lib/email";
import { signedUrlFor, EMAIL_SIGNED_URL_TTL } from "../../../../lib/storage";
import type { ConceptInput, DesignConcept } from "../../../../lib/design-engine/conceptTypes";

interface ConfirmPaymentBody {
  sessionId: string;
}

// Called once the browser comes back from a real Stripe Checkout redirect
// (see /api/stripe/order-checkout). Never trusts the client's say-so that
// payment succeeded — re-verifies the session directly with Stripe here,
// server-side, before marking the order paid or spending anything on
// OpenAI. This is also where the deferred, real final-design render is
// started (the whole point of the concept_snapshot/customer_info_snapshot
// columns — see migration_006's comment for why: a real cross-domain
// redirect to Stripe and back loses all in-memory React state, so the
// design inputs have to be recoverable from the order row alone). It is only
// started here, not awaited — /render-status collects it.
export async function POST(req: NextRequest, ctx: RouteContext<"/api/orders/[id]/confirm-payment">) {
  if (!isStripeConfigured) {
    return NextResponse.json({ error: "Stripe no está configurado", code: "stripe_not_configured" }, { status: 503 });
  }

  const { id } = await ctx.params;
  const { sessionId } = (await req.json()) as ConfirmPaymentBody;
  if (!sessionId) {
    return NextResponse.json({ error: "Falta sessionId" }, { status: 400 });
  }

  const { data: order, error: fetchError } = await supabaseAdmin
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !order) {
    return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
  }

  let session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Stripe error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  if (session.metadata?.order_id !== id || session.payment_status !== "paid") {
    return NextResponse.json({ error: "El pago no pudo verificarse para este pedido" }, { status: 402 });
  }

  // Belt and braces on top of server-side pricing: confirm Stripe actually
  // collected what the order says it costs. Without this, "paid" alone was
  // enough — a session for one dollar confirmed a nine-hundred-dollar order.
  const expectedCents = Math.round(Number(order.total_usd) * 100);
  if (session.amount_total !== expectedCents) {
    console.error(
      `confirm-payment amount mismatch on ${id}: cobrado ${session.amount_total}, esperado ${expectedCents}`
    );
    return NextResponse.json({ error: "El importe pagado no coincide con el pedido" }, { status: 402 });
  }

  let current = order;
  const justPaid = !current.paid;
  if (!current.paid) {
    const { data: updated, error: payError } = await supabaseAdmin
      .from("orders")
      .update({ paid: true })
      .eq("id", id)
      .select()
      .single();
    if (payError) {
      console.error("confirm-payment mark-paid error:", payError.message);
      return NextResponse.json({ error: payError.message }, { status: 500 });
    }
    current = updated;
  }

  // Kick the render off as a background job and return. It takes ~110s,
  // and Vercel's Hobby plan kills any function at 60s — waiting here meant
  // the customer paid and the design silently never attached. The images
  // are collected by /render-status, which the confirmation page polls.
  if (!current.front_image_url && !current.render_front_id && current.concept_snapshot && current.customer_info_snapshot) {
    try {
      const snapshot = current.concept_snapshot as DesignConcept & {
        conceptNumber?: number | null;
        referenceImageUrl?: string | null;
      };
      const info = current.customer_info_snapshot as ConceptInput;
      // OpenAI fetches this URL itself, and the bucket is private now — hand
      // it a signed one or the model renders with no reference and the
      // "exact copy" stops being exact.
      const referenceImageUrl = await signedUrlFor(snapshot.referenceImageUrl);

      const { frontId, backId } = await startFinalRender(
        FINAL_RENDER_SYSTEM_PROMPT,
        buildFinalRenderUserPrompt(
          info,
          snapshot,
          snapshot.conceptNumber ?? 1,
          !!referenceImageUrl,
          !!current.qr_code_id
        ),
        "high",
        referenceImageUrl
      );

      const { data: withJobs } = await supabaseAdmin
        .from("orders")
        .update({ render_front_id: frontId, render_back_id: backId, render_status: "pending" })
        .eq("id", id)
        .select()
        .single();
      if (withJobs) current = withJobs;
    } catch (err: unknown) {
      // The payment stands either way. Leaving render_front_id null means
      // a later call to this route will try again rather than the order
      // being stuck forever with no design.
      console.error("confirm-payment start render error:", err instanceof Error ? err.message : err);
    }
  }

  // Fires once, right when the order first transitions to paid — guarded
  // by justPaid rather than re-checking current.paid, since a reload of
  // this same confirmation page would otherwise re-trigger it every time.
  // Sent after the design-generation attempt above so the email can link
  // the final files directly when they're ready in time.
  if (justPaid && current.contact_email) {
    await sendOrderConfirmationEmail({
      to: current.contact_email,
      orderId: current.id,
      fullName: current.ship_full_name || current.contact_email,
      quantity: current.quantity,
      totalUsd: Number(current.total_usd),
      shipAddress: current.ship_address || "",
      shipCity: current.ship_city || "",
      shipState: current.ship_state || "",
      shipZip: current.ship_zip || "",
      // A link in an email has to still work tomorrow, so these get a much
      // longer life than the ones the website hands out.
      frontImageUrl: await signedUrlFor(current.front_image_url, EMAIL_SIGNED_URL_TTL),
      backImageUrl: await signedUrlFor(current.back_image_url, EMAIL_SIGNED_URL_TTL),
      pdfUrl: current.wants_email
        ? await signedUrlFor(current.pdf_url, EMAIL_SIGNED_URL_TTL)
        : null,
    });
  }

  return NextResponse.json({ order: await presentOrderForCustomer(current) });
}
