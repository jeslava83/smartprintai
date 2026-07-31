import { NextRequest, NextResponse } from "next/server";
import { getSessionUserId } from "../../lib/supabase/server";
import { supabaseAdmin } from "../../lib/supabase/admin";

type PaymentMethod = "card" | "apple" | "google" | "paypal";

interface CreateOrderBody {
  designId?: string;
  frontImageUrl?: string;
  backImageUrl?: string;
  pdfUrl?: string;
  quantity: string;
  wantsEmail: boolean;
  unitPriceUsd: number;
  totalUsd: number;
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

// "Mi Cuenta" order history — GET lists the logged-in user's own orders,
// POST creates one at checkout. Both require a real session; card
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

  return NextResponse.json({ orders: data });
}

export async function POST(req: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Debes iniciar sesión para completar tu pedido" }, { status: 401 });
  }

  const body = (await req.json()) as CreateOrderBody;
  if (!body.quantity || !body.shipping?.fullName || !body.shipping?.address || !body.paymentMethod) {
    return NextResponse.json({ error: "Faltan datos del pedido" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("orders")
    .insert({
      user_id: userId,
      design_id: body.designId ?? null,
      front_image_url: body.frontImageUrl ?? null,
      back_image_url: body.backImageUrl ?? null,
      pdf_url: body.pdfUrl ?? null,
      quantity: body.quantity,
      wants_email: !!body.wantsEmail,
      unit_price_usd: body.unitPriceUsd,
      total_usd: body.totalUsd,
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

  return NextResponse.json({ order: data });
}
