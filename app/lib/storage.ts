// ── Order design storage ─────────────────────────────────────────────────
// The final AI-rendered front/back/PDF used to be stored as raw base64
// data: URLs directly in the `orders` row — simple, but every order row
// carried several MB of inline text and the admin panel had nothing real
// to "download". Files live in a Supabase Storage bucket instead, and the
// row keeps a small reference to them.
//
// The bucket used to be public-read. That made every design reachable by
// anyone holding the URL, with no credential and no expiry — a link
// forwarded in an email stayed live forever. It is private now, and every
// URL handed out is signed and expires (see signedUrlFor below).

import { supabaseAdmin } from "./supabase/admin";

const BUCKET = "order-designs";

/** An hour is plenty for a page the customer is looking at right now. */
export const SIGNED_URL_TTL = 60 * 60;
/** Links inside an email have to survive the customer getting to it later. */
export const EMAIL_SIGNED_URL_TTL = 60 * 60 * 24 * 30;

/**
 * Uploads a `data:<mime>;base64,<...>` URL to Storage under
 * `orderId/filename`.
 *
 * Returns the public-form URL even though the bucket is private: it is a
 * stable, self-describing reference to the object, it is what the existing
 * `orders` rows already hold, and nothing can be fetched with it. Every
 * read path runs it through signedUrlFor first.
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

/**
 * Pulls the object path back out of a stored URL. Handles both the
 * public form (`/object/public/<bucket>/<path>`) and an already-signed one
 * (`/object/sign/<bucket>/<path>?token=…`), so re-signing an URL that was
 * already signed works rather than producing something malformed.
 */
export function storagePathFromUrl(url: string): string | null {
  const match = url.match(new RegExp(`/object/(?:public|sign)/${BUCKET}/(.+?)(?:\\?|$)`));
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Turns a stored reference into a URL that actually works, for a while.
 * Returns null if the object can't be signed — callers treat that the same
 * as "no file yet" rather than handing out something broken.
 */
export async function signedUrlFor(
  storedUrl: string | null | undefined,
  expiresIn: number = SIGNED_URL_TTL
): Promise<string | null> {
  if (!storedUrl) return null;
  const path = storagePathFromUrl(storedUrl);
  if (!path) return null;

  const { data, error } = await supabaseAdmin.storage.from(BUCKET).createSignedUrl(path, expiresIn);
  if (error || !data?.signedUrl) {
    console.error("signedUrlFor error:", error?.message, "for", path);
    return null;
  }
  return data.signedUrl;
}
