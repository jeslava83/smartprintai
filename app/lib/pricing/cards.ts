// ── Print-order pricing (server-side source of truth) ────────────────────
// These numbers used to live only in page.tsx, which meant the browser told
// the server what to charge: /api/stripe/order-checkout built the Stripe
// line item straight from `body.totalUsd`. Anyone could POST
// {quantity:"50,000", totalUsd:1} and get 50,000 cards for a dollar, and
// confirm-payment would happily accept it because it only checked that the
// session was paid, never for how much.
//
// Now the server recomputes the total from the quantity alone and ignores
// whatever the client claims. page.tsx keeps its own copy purely to render
// the summary; if the two ever disagree, this file wins and checkout is
// rejected rather than silently mispriced.

export const CARD_PRICES: Record<string, number> = {
  "1,000": 75,
  "2,000": 145,
  "5,000": 200,
  "10,000": 350,
  "20,000": 550,
  "50,000": 950,
};

/** Flat shipping fee per quantity tier — tracks real carrier cost by weight. */
export const CARD_SHIPPING: Record<string, number> = {
  "1,000": 15,
  "2,000": 15,
  "5,000": 20,
  "10,000": 30,
  "20,000": 60,
  "50,000": 150,
};

/** The "send me the print-ready PDF" add-on. */
export const PDF_ADDON_USD = 5;

export interface PricedOrder {
  unitPriceUsd: number;
  shippingUsd: number;
  addonUsd: number;
  totalUsd: number;
}

/**
 * Authoritative price for an order. Returns null for a quantity that isn't
 * one of the six tiers — callers must reject the request rather than fall
 * back to anything, since an unpriceable order is either a bug or someone
 * probing the endpoint.
 */
export function priceOrder(quantity: string, wantsPdf: boolean): PricedOrder | null {
  const unitPriceUsd = CARD_PRICES[quantity];
  const shippingUsd = CARD_SHIPPING[quantity];
  if (unitPriceUsd === undefined || shippingUsd === undefined) return null;

  const addonUsd = wantsPdf ? PDF_ADDON_USD : 0;
  return {
    unitPriceUsd,
    shippingUsd,
    addonUsd,
    totalUsd: unitPriceUsd + shippingUsd + addonUsd,
  };
}
