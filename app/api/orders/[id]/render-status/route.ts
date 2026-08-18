import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "../../../../lib/supabase/admin";
import { presentOrderForCustomer } from "../../../../lib/orders/redact";
import { collectRenderedSide } from "../../../../lib/design-engine/openaiClient";
import { assembleAndStoreDesign } from "../../../../lib/design-engine/assembleDesign";
import type { DesignConcept } from "../../../../lib/design-engine/conceptTypes";

// Polled by the confirmation page while the gears animation is on screen.
//
// The render itself runs as an OpenAI background job, started by
// confirm-payment. This route only asks "are both sides done yet?" — and the
// first time the answer is yes, it does the assembly (print spec, QR swap,
// PDF, Storage upload) and writes the URLs onto the order. Every call here
// finishes in well under Vercel's 60s function limit, which is the whole
// reason the render was moved out of the request in the first place.
//
// Gated on the Stripe session id, same as the order GET: order ids travel in
// emails, session ids don't.
export async function GET(req: NextRequest, ctx: RouteContext<"/api/orders/[id]/render-status">) {
  const { id } = await ctx.params;
  const sessionId = req.nextUrl.searchParams.get("session_id");
  if (!sessionId) {
    return NextResponse.json({ error: "Falta session_id" }, { status: 400 });
  }

  const { data: order, error } = await supabaseAdmin
    .from("orders")
    .select("*")
    .eq("id", id)
    .eq("stripe_session_id", sessionId)
    .maybeSingle();

  if (error) {
    console.error("render-status read error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!order) {
    return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
  }

  // Already finished (or finished by a parallel poll) — nothing to do.
  if (order.front_image_url) {
    return NextResponse.json({ status: "done", order: await presentOrderForCustomer(order) });
  }
  if (!order.render_front_id || !order.render_back_id) {
    // confirm-payment hasn't run, or failed to start the jobs. The client
    // keeps polling; re-calling confirm-payment is what retries it.
    return NextResponse.json({
      status: order.render_status === "failed" ? "failed" : "pending",
      order: await presentOrderForCustomer(order),
    });
  }

  const [front, back] = await Promise.all([
    collectRenderedSide(order.render_front_id, "high"),
    collectRenderedSide(order.render_back_id, "high"),
  ]);

  if (front.state === "failed" || back.state === "failed") {
    const message = front.state === "failed" ? front.message : back.state === "failed" ? back.message : "";
    console.error("render-status job failed:", message);
    await supabaseAdmin.from("orders").update({ render_status: "failed" }).eq("id", id);
    // The customer already paid; this needs a manual re-trigger, so the
    // message stays internal rather than being surfaced verbatim.
    return NextResponse.json({ status: "failed", order: await presentOrderForCustomer(order) });
  }
  if (front.state !== "done" || back.state !== "done") {
    return NextResponse.json({ status: "pending", order: await presentOrderForCustomer(order) });
  }

  try {
    const snapshot = (order.concept_snapshot || {}) as DesignConcept;
    const { frontImageUrl, backImageUrl, pdfUrl } = await assembleAndStoreDesign(
      id,
      front.imageBase64,
      back.imageBase64,
      order.qr_code_id ?? null,
      snapshot.accent
    );

    const { data: updated, error: saveError } = await supabaseAdmin
      .from("orders")
      .update({
        front_image_url: frontImageUrl,
        back_image_url: backImageUrl,
        pdf_url: pdfUrl,
        render_status: "done",
      })
      .eq("id", id)
      .select()
      .single();
    if (saveError) throw new Error(saveError.message);

    return NextResponse.json({ status: "done", order: await presentOrderForCustomer(updated) });
  } catch (err: unknown) {
    // Left as pending on purpose: the OpenAI jobs still hold the images, so
    // the next poll can retry the assembly without re-rendering anything.
    console.error("render-status assemble error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ status: "pending", order: await presentOrderForCustomer(order) });
  }
}
