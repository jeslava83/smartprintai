import { NextRequest, NextResponse } from "next/server";
import { stripe, isStripeConfigured } from "../../../lib/stripe/client";
import { getSessionUserId } from "../../../lib/supabase/server";
import { supabaseAdmin } from "../../../lib/supabase/admin";
import type { ConceptInput, DesignConcept } from "../../../lib/design-engine/conceptTypes";
import { priceOrder } from "../../../lib/pricing/cards";
import { normalizeContactInput } from "../../../lib/design-engine/normalizeContact";

type PaymentMethod = "card" | "apple" | "google" | "paypal";

interface OrderCheckoutBody {
  designId?: string;
  quantity: string;
  wantsEmail: boolean;
  // Deliberately absent: the price is computed server-side from
  // `quantity` (see lib/pricing/cards.ts). The client may still send these
  // keys; they are ignored.
  email?: string;
  shipping: {
    fullName: string;
    address: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  };
  paymentMethod: PaymentMethod;
  // Needed to render the real final design AFTER a successful Stripe
  // redirect, once all in-memory React state on the client is gone —
  // see migration_006's comment for why these get snapshotted server-side.
  concept: DesignConcept;
  info: ConceptInput;
  /** 1-based column of the chosen option in the comparison image. */
  conceptNumber?: number;
  /** Storage URL of the comparison image the customer approved. */
  referenceImageUrl?: string | null;
  /** Row in qr_codes to stamp onto the back of the card, if the customer added one. */
  qrCodeId?: string | null;
}

// Creates the order row (unpaid) and a real Stripe Checkout Session for the
// print-order total, then hands back the hosted checkout URL to redirect
// to. Mirrors /api/stripe/checkout's shape (the credits purchase flow) but
// for a variable-amount print order instead of a fixed credit package, and
// does NOT require login — see /api/orders' POST for why.
export async function POST(req: NextRequest) {
  if (!isStripeConfigured) {
    return NextResponse.json(
      { error: "El pago todavía no está disponible. Vuelve pronto.", code: "stripe_not_configured" },
      { status: 503 }
    );
  }

  const userId = await getSessionUserId(); // null is fine — guest checkout
  const body = (await req.json()) as OrderCheckoutBody;

  if (!body.quantity || !body.shipping?.fullName || !body.shipping?.address || !body.concept || !body.info) {
    return NextResponse.json({ error: "Faltan datos del pedido" }, { status: 400 });
  }

  // The price is decided here, never by the caller. body.unitPriceUsd and
  // body.totalUsd are ignored entirely — they used to drive the Stripe
  // amount, which meant anyone could name their own price.
  const price = priceOrder(body.quantity, !!body.wantsEmail);
  if (!price) {
    return NextResponse.json({ error: "Cantidad no válida" }, { status: 400 });
  }

  // This URL is handed to OpenAI, which fetches it server-side. Accepting an
  // arbitrary one would turn checkout into a request-forwarding gadget, so
  // only files from our own public Storage bucket are allowed through.
  const storagePrefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/`;
  const referenceImageUrl =
    typeof body.referenceImageUrl === "string" && body.referenceImageUrl.startsWith(storagePrefix)
      ? body.referenceImageUrl
      : null;

  const { data: order, error } = await supabaseAdmin
    .from("orders")
    .insert({
      user_id: userId,
      contact_email: body.email ?? null,
      qr_code_id: body.qrCodeId ?? null,
      design_id: body.designId ?? null,
      quantity: body.quantity,
      wants_email: !!body.wantsEmail,
      unit_price_usd: price.unitPriceUsd,
      total_usd: price.totalUsd,
      ship_full_name: body.shipping.fullName,
      ship_address: body.shipping.address,
      ship_city: body.shipping.city ?? null,
      ship_state: body.shipping.state ?? null,
      ship_zip: body.shipping.zip ?? null,
      ship_country: body.shipping.country ?? null,
      payment_method: body.paymentMethod || "card",
      paid: false,
      // The chosen option, plus the two extra fields the post-payment
      // render needs to reproduce it faithfully. Tucked into the existing
      // jsonb column rather than new columns so this needs no migration;
      // reading it back as a DesignConcept still works, the extra keys are
      // simply ignored by that cast.
      concept_snapshot: {
        ...body.concept,
        conceptNumber: body.conceptNumber ?? null,
        referenceImageUrl,
      },
      // Same cleanup the previews got, so the snapshot the paid render is
      // built from carries the identical text.
      customer_info_snapshot: normalizeContactInput(body.info),
    })
    .select()
    .single();

  if (error) {
    console.error("order-checkout insert error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const origin = req.headers.get("origin") || req.nextUrl.origin;

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "usd",
            unit_amount: Math.round(price.totalUsd * 100),
            product_data: { name: `SmartPrint AI — ${body.quantity} tarjetas` },
          },
          quantity: 1,
        },
      ],
      metadata: { order_id: order.id },
      // Stripe always asks for an email, so without this the customer types
      // it a second time — and can mistype it, leaving the order confirmation
      // pointing somewhere they never see. Prefer what they already gave us.
      ...(order.contact_email ? { customer_email: order.contact_email } : {}),
      success_url: `${origin}/?order_id=${order.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/?orderCancelled=1`,
    });

    await supabaseAdmin.from("orders").update({ stripe_session_id: session.id }).eq("id", order.id);

    return NextResponse.json({ url: session.url, orderId: order.id });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Stripe error";
    console.error("order-checkout session error:", msg);
    // The order row exists but has no Stripe session — harmless orphan,
    // same as any other abandoned-before-payment order (never gets `paid`).
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
