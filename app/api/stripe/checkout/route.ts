import { NextRequest, NextResponse } from "next/server";
import { stripe, isStripeConfigured } from "../../../lib/stripe/client";
import { getSessionUserId } from "../../../lib/supabase/server";
import { CREDIT_PACKAGES, PackageSize } from "../../../lib/credits/pricing";

export async function POST(req: NextRequest) {
  // Checked before touching the DB or the SDK — deploys fine with no
  // STRIPE_SECRET_KEY set, this just keeps checkout disabled with a clear
  // reason until the key is added (no code change needed to turn it on).
  if (!isStripeConfigured) {
    return NextResponse.json(
      { error: "La compra de diseños todavía no está disponible. Vuelve pronto.", code: "stripe_not_configured" },
      { status: 503 }
    );
  }

  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Debes iniciar sesión para comprar diseños" }, { status: 401 });
  }

  const { packageSize } = (await req.json()) as { packageSize?: PackageSize };
  const pkg = CREDIT_PACKAGES.find((p) => p.size === packageSize);
  if (!pkg) {
    return NextResponse.json({ error: "Paquete inválido" }, { status: 400 });
  }

  const priceId = process.env[pkg.envKey];
  const origin = req.headers.get("origin") || req.nextUrl.origin;

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: priceId
        ? [{ price: priceId, quantity: 1 }]
        : [
            {
              // Falls back to an inline price if the Stripe Price ID env var
              // hasn't been configured yet, so checkout still works while
              // you finish setting up STRIPE_PRICE_5/20/50.
              price_data: {
                currency: "usd",
                unit_amount: Math.round(pkg.priceUsd * 100),
                product_data: { name: `SmartPrint AI — ${pkg.size} diseños` },
              },
              quantity: 1,
            },
          ],
      metadata: { user_id: userId, package_size: String(pkg.size) },
      success_url: `${origin}/?checkout=success`,
      cancel_url: `${origin}/?checkout=cancelled`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Stripe error";
    console.error("stripe/checkout error:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
