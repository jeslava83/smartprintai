import { NextRequest, NextResponse } from "next/server";
import { stripe, isStripeConfigured } from "../../../../lib/stripe/client";
import { supabaseAdmin } from "../../../../lib/supabase/admin";
import { runWithCostContext } from "../../../../lib/credits/costContext";
import { generateFinalRenderCall } from "../../../../lib/design-engine/openaiClient";
import { FINAL_RENDER_SYSTEM_PROMPT, buildFinalRenderUserPrompt } from "../../../../lib/design-engine/finalPrompt";
import { buildCardPdf, pdfBytesToDataUrl } from "../../../../lib/pdfExport";
import { toPrintReadyPng } from "../../../../lib/design-engine/printSpec";
import { compositeQrOntoBack } from "../../../../lib/qr/render";
import { uploadDataUrlToStorage } from "../../../../lib/storage";
import { sendOrderConfirmationEmail } from "../../../../lib/email";
import type { ConceptInput, DesignConcept } from "../../../../lib/design-engine/conceptTypes";

// This route waits on two real image renders, so it needs far more than the
// platform default. Vercel reads this from the build output: Pro allows up
// to 800s, Hobby caps every function at 60s no matter what is set here — on
// Hobby this route will time out and the design silently never attaches.
export const maxDuration = 300;

interface ConfirmPaymentBody {
  sessionId: string;
}

// Called once the browser comes back from a real Stripe Checkout redirect
// (see /api/stripe/order-checkout). Never trusts the client's say-so that
// payment succeeded — re-verifies the session directly with Stripe here,
// server-side, before marking the order paid or spending anything on
// OpenAI. This is also where the deferred, real final-design render
// happens (the whole point of the concept_snapshot/customer_info_snapshot
// columns — see migration_006's comment for why: a real cross-domain
// redirect to Stripe and back loses all in-memory React state, so the
// design inputs have to be recoverable from the order row alone).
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

  // Render the real final design exactly once per order (guarded by
  // front_image_url still being null — same idempotency pattern as the
  // PATCH route's image-attach case), using the snapshots taken before the
  // Stripe redirect instead of any client-supplied state.
  if (!current.front_image_url && current.concept_snapshot && current.customer_info_snapshot) {
    try {
      const snapshot = current.concept_snapshot as DesignConcept & {
        conceptNumber?: number | null;
        referenceImageUrl?: string | null;
      };
      const concept = snapshot;
      const info = current.customer_info_snapshot as ConceptInput;
      const conceptNumber = snapshot.conceptNumber ?? 1;
      const referenceImageUrl = snapshot.referenceImageUrl ?? null;

      const { front, back } = await runWithCostContext(
        { designId: current.design_id || current.id, userId: current.user_id },
        () =>
          generateFinalRenderCall(
            FINAL_RENDER_SYSTEM_PROMPT,
            buildFinalRenderUserPrompt(info, concept, conceptNumber, !!referenceImageUrl, !!current.qr_code_id),
            "high",
            referenceImageUrl
          )
      );

      // Normalise to the printer's spec (1450x850 @ 400 DPI) before anything
      // is stored or handed to the customer — the model's raw output is a
      // different aspect ratio and carries no DPI tag.
      const [frontPrint, backPrintRaw] = await Promise.all([
        toPrintReadyPng(Buffer.from(front, "base64")),
        toPrintReadyPng(Buffer.from(back, "base64")),
      ]);

      // Stamp the QR on afterwards, at full print resolution, so it is a real
      // scannable code rather than something the image model drew.
      let backPrint = backPrintRaw;
      if (current.qr_code_id) {
        const { data: qr } = await supabaseAdmin
          .from("qr_codes")
          .select("target_url")
          .eq("id", current.qr_code_id)
          .maybeSingle();
        if (qr?.target_url) {
          try {
            backPrint = await compositeQrOntoBack(backPrintRaw, qr.target_url, concept.accent);
          } catch (err) {
            // Never lose the whole design over the QR — ship the card without
            // it and leave a trace, rather than failing a paid order.
            console.error("confirm-payment QR composite failed:", err instanceof Error ? err.message : err);
          }
        }
      }
      const frontDataUrl = `data:image/png;base64,${frontPrint.toString("base64")}`;
      const backDataUrl = `data:image/png;base64,${backPrint.toString("base64")}`;
      const pdfBytes = await buildCardPdf(frontDataUrl, backDataUrl);
      const pdfDataUrl = pdfBytesToDataUrl(pdfBytes);

      // Uploaded to Storage instead of kept as inline base64 — real,
      // small URLs on the order row, and something the admin panel can
      // actually link to for download (see [[project_smartprint_architecture]]
      // for why this replaced the old inline-data-URL approach).
      const [frontImageUrl, backImageUrl, pdfUrl] = await Promise.all([
        uploadDataUrlToStorage(frontDataUrl, id, "front.png"),
        uploadDataUrlToStorage(backDataUrl, id, "back.png"),
        uploadDataUrlToStorage(pdfDataUrl, id, "design.pdf"),
      ]);

      const { data: withDesign, error: designError } = await supabaseAdmin
        .from("orders")
        .update({ front_image_url: frontImageUrl, back_image_url: backImageUrl, pdf_url: pdfUrl })
        .eq("id", id)
        .select()
        .single();
      if (!designError) current = withDesign;
    } catch (err: unknown) {
      // Payment is already confirmed and the order already exists either
      // way — a render failure here doesn't strand the customer, it just
      // means the order shows without a design attached yet. Not
      // retried automatically; would need a manual/admin re-trigger.
      console.error("confirm-payment render error:", err instanceof Error ? err.message : err);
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
      frontImageUrl: current.front_image_url,
      backImageUrl: current.back_image_url,
      pdfUrl: current.pdf_url,
    });
  }

  return NextResponse.json({ order: current });
}
