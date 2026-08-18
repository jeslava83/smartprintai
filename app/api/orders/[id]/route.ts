import { NextRequest, NextResponse } from "next/server";
import { getSessionUserId } from "../../../lib/supabase/server";
import { supabaseAdmin } from "../../../lib/supabase/admin";
import { presentOrderForCustomer } from "../../../lib/orders/redact";

// Lightweight read used the instant the customer lands back from Stripe, so
// the confirmation screen (order number, quantity, address, total) can paint
// immediately instead of waiting on confirm-payment, which has to verify the
// payment with Stripe first. The design itself arrives later, via
// /render-status.
//
// Gated on the Stripe session id matching the one recorded when checkout was
// created: the order id alone is not enough, since ids travel in
// confirmation emails and links. Only whoever actually completed this
// checkout holds the session id.
export async function GET(req: NextRequest, ctx: RouteContext<"/api/orders/[id]">) {
  const { id } = await ctx.params;
  const sessionId = req.nextUrl.searchParams.get("session_id");
  if (!sessionId) {
    return NextResponse.json({ error: "Falta session_id" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("orders")
    .select("*")
    .eq("id", id)
    .eq("stripe_session_id", sessionId)
    .maybeSingle();

  if (error) {
    console.error("orders GET error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
  }
  return NextResponse.json({ order: await presentOrderForCustomer(data) });
}

interface PatchBody {
  // Links a guest order (user_id null) to the caller's account, once they
  // create one after checkout so they can see this order under "Mi
  // Cuenta". Requires a real session — the id alone isn't enough to claim
  // an order, since ids can be shared (e.g. an order confirmation email).
  claim?: boolean;
}

// Only handles claiming a guest order for a newly-created account —
// attaching the final design's image/pdf URLs is done directly by
// /api/orders/[id]/confirm-payment (server-side, right after the render
// completes), not through this route.
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/orders/[id]">) {
  const { id } = await ctx.params;
  const body = (await req.json()) as PatchBody;

  if (!body.claim) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });
  }
  const { data, error } = await supabaseAdmin
    .from("orders")
    .update({ user_id: userId })
    .eq("id", id)
    .is("user_id", null)
    .select()
    .maybeSingle();
  if (error) {
    console.error("orders PATCH claim error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ order: await presentOrderForCustomer(data) });
}
