import { NextRequest, NextResponse } from "next/server";
import { getSessionUserId } from "../../lib/supabase/server";
import { supabaseAdmin } from "../../lib/supabase/admin";
import { priceOrder } from "../../lib/pricing/cards";
import { presentOrderForCustomer } from "../../lib/orders/redact";

type PaymentMethod = "card" | "apple" | "google" | "paypal";

interface CreateOrderBody {
  designId?: string;
  frontImageUrl?: string;
  backImageUrl?: string;
  pdfUrl?: string;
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
}

// "Mi Cuenta" order history — GET lists the logged-in user's own orders
// (requires a real session, since it's scoped by user_id). POST creates an
// order at checkout and does NOT require login — placing a print order
// only gates on payment, not on having an account (see project memory
// 2026-08-03). If the customer happens to be logged in, the order is
// linked to their account automatically; otherwise it's a guest order
// (user_id null, identified by contact_email) that can be claimed later
// via PATCH /api/orders/[id] if they create an account afterwards. Card
// number/expiry/CVV are never accepted here (see CreateOrderBody — only
// paymentMethod, which button the customer picked, not their card details).
export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });
  }

  const { data, error } = await supabaseAdmin
    .from("orders")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("orders GET error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Signed in parallel — one round trip per file would make a long order
  // history crawl.
  const orders = await Promise.all((data || []).map((o) => presentOrderForCustomer(o)));
  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  const userId = await getSessionUserId(); // null is fine — guest checkout

  const body = (await req.json()) as CreateOrderBody;
  if (!body.quantity || !body.shipping?.fullName || !body.shipping?.address || !body.paymentMethod) {
    return NextResponse.json({ error: "Faltan datos del pedido" }, { status: 400 });
  }

  // Priced server-side for the same reason as /api/stripe/order-checkout —
  // an order row whose total came from the client is a bad record even when
  // no money moves through this route.
  const price = priceOrder(body.quantity, !!body.wantsEmail);
  if (!price) {
    return NextResponse.json({ error: "Cantidad no válida" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("orders")
    .insert({
      user_id: userId,
      contact_email: body.email ?? null,
      design_id: body.designId ?? null,
      front_image_url: body.frontImageUrl ?? null,
      back_image_url: body.backImageUrl ?? null,
      pdf_url: body.pdfUrl ?? null,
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
      payment_method: body.paymentMethod,
    })
    .select()
    .single();

  if (error) {
    console.error("orders POST error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ order: await presentOrderForCustomer(data) });
}
