// ── What a customer is allowed to see of their own order ─────────────────
// The print-ready PDF is a $5 add-on, but the gate for it was purely
// visual: page.tsx hid the download button, while every customer-facing
// endpoint still returned `pdf_url` in the JSON. Opening the network tab
// was enough to take it for free — and the Storage bucket is public-read,
// so the URL works for anyone who has it.
//
// Admin responses deliberately do NOT go through this: the operator needs
// the file regardless of what the customer paid for.

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Strips the PDF URL from an order unless the customer actually bought the
 * download. Everything else on the row is theirs to see.
 */
export function redactOrderForCustomer<T extends Record<string, any> | null>(order: T): T {
  if (!order) return order;
  if (order.wants_email) return order;
  return { ...order, pdf_url: null } as T;
}
