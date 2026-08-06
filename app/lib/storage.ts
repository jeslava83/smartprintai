// ── Order design storage ─────────────────────────────────────────────────
// The final AI-rendered front/back/PDF used to be stored as raw base64
// data: URLs directly in the `orders` row — simple, but every order row
// carried several MB of inline text and the admin panel had nothing real
// to "download". This uploads each file to a public Supabase Storage
// bucket instead and returns a real, small URL to store on the order.

import { supabaseAdmin } from "./supabase/admin";

const BUCKET = "order-designs";

/**
 * Uploads a `data:<mime>;base64,<...>` URL to Storage under
 * `orderId/filename` and returns its public URL. Bucket is public-read
 * (order design files aren't sensitive — no card numbers, no PII beyond
 * what the customer already put on their own business card), so no
 * signed-URL machinery is needed.
 */
export async function uploadDataUrlToStorage(
  dataUrl: string,
  orderId: string,
  filename: string
): Promise<string> {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) throw new Error("uploadDataUrlToStorage: not a base64 data URL");
  const [, mime, base64] = match;
  const bytes = Buffer.from(base64, "base64");

  const path = `${orderId}/${filename}`;
  const { error } = await supabaseAdmin.storage
    .from(BUCKET)
    .upload(path, bytes, { contentType: mime, upsert: true });
  if (error) throw new Error(`uploadDataUrlToStorage: ${error.message}`);

  const { data } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
