// ── What a customer is allowed to see of their own order ─────────────────
// Two jobs, both about handing out less than the row contains:
//
//  1. The print-ready PDF is a $5 add-on, but the gate for it was purely
//     visual — page.tsx hid the download button while every endpoint still
//     returned `pdf_url`. Opening the network tab was enough.
//  2. The stored URLs point at a private bucket and don't work on their
//     own. Every file link handed out is signed here, so it expires instead
//     of living forever in whatever inbox it gets forwarded to.
//
// Admin responses use presentOrderForAdmin instead: the operator needs the
// files regardless of what the customer paid for.

import { signedUrlFor, SIGNED_URL_TTL } from "../storage";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Order = Record<string, any>;

async function withSignedFiles(order: Order, ttl: number): Promise<Order> {
  const [front, back, pdf] = await Promise.all([
    signedUrlFor(order.front_image_url, ttl),
    signedUrlFor(order.back_image_url, ttl),
    signedUrlFor(order.pdf_url, ttl),
  ]);
  return { ...order, front_image_url: front, back_image_url: back, pdf_url: pdf };
}

/**
 * The customer's own view of their order: signed, expiring file links, and
 * no PDF at all unless they bought the download.
 */
export async function presentOrderForCustomer<T extends Order | null>(
  order: T,
  ttl: number = SIGNED_URL_TTL
): Promise<T> {
  if (!order) return order;
  const signed = await withSignedFiles(order, ttl);
  if (!order.wants_email) signed.pdf_url = null;
  return signed as T;
}

/** Same signing, no redaction — the operator gets every file. */
export async function presentOrderForAdmin<T extends Order | null>(
  order: T,
  ttl: number = SIGNED_URL_TTL
): Promise<T> {
  if (!order) return order;
  return (await withSignedFiles(order, ttl)) as T;
}
