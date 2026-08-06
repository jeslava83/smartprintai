// ── QR destinations ──────────────────────────────────────────────────────
// Turns whatever the customer pastes into a URL that actually works when
// scanned. People paste "@mihandle", "instagram.com/mihandle", a phone
// number, or a full URL — all of those should end up correct, because a QR
// that leads nowhere is worse than no QR at all: it gets printed a thousand
// times before anyone notices.

export type QrKind = "web" | "instagram" | "facebook" | "whatsapp" | "google_reviews";

export const QR_KINDS: QrKind[] = ["web", "instagram", "facebook", "whatsapp", "google_reviews"];

export interface QrNormalizeResult {
  ok: boolean;
  url?: string;
  /** Machine-readable so the UI can translate it; never shown raw. */
  error?: "empty" | "invalid_url" | "invalid_handle" | "invalid_phone" | "unknown_kind";
}

const stripHandle = (raw: string) =>
  raw.trim().replace(/^@/, "").replace(/\/+$/, "");

/** Digits only — the shape WhatsApp's wa.me links require. */
const digitsOnly = (raw: string) => raw.replace(/[^\d]/g, "");

function asUrl(raw: string): QrNormalizeResult {
  // Add https:// when it's missing, which is how most people type an
  // address. Without a scheme, `new URL` throws and phone cameras treat the
  // payload as plain text instead of a link.
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return { ok: false, error: "invalid_url" };
  }
  // A bare word like "mitienda" parses fine but is not a real destination.
  if (!parsed.hostname.includes(".") || parsed.hostname.endsWith(".")) {
    return { ok: false, error: "invalid_url" };
  }
  return { ok: true, url: parsed.toString() };
}

export function normalizeQrTarget(kind: QrKind, rawInput: string): QrNormalizeResult {
  const raw = (rawInput || "").trim();
  if (!raw) return { ok: false, error: "empty" };

  switch (kind) {
    case "web":
      return asUrl(raw);

    case "instagram": {
      if (/^https?:\/\//i.test(raw) || /instagram\.com/i.test(raw)) return asUrl(raw);
      const handle = stripHandle(raw);
      if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) return { ok: false, error: "invalid_handle" };
      return { ok: true, url: `https://instagram.com/${handle}` };
    }

    case "facebook": {
      if (/^https?:\/\//i.test(raw) || /facebook\.com|fb\.me/i.test(raw)) return asUrl(raw);
      const handle = stripHandle(raw);
      if (!/^[A-Za-z0-9.]{3,60}$/.test(handle)) return { ok: false, error: "invalid_handle" };
      return { ok: true, url: `https://facebook.com/${handle}` };
    }

    case "whatsapp": {
      if (/wa\.me|whatsapp\.com/i.test(raw)) return asUrl(raw);
      const digits = digitsOnly(raw);
      // 10 digits = a US number without country code; assume +1 rather than
      // producing a wa.me link that silently fails to open a chat.
      const full = digits.length === 10 ? `1${digits}` : digits;
      if (full.length < 11 || full.length > 15) return { ok: false, error: "invalid_phone" };
      return { ok: true, url: `https://wa.me/${full}` };
    }

    case "google_reviews": {
      // Google review links are opaque (g.page, maps app links, place ids) —
      // there is no handle format to build, so this only accepts a real URL.
      if (!/^https?:\/\//i.test(raw) && !/\./.test(raw)) return { ok: false, error: "invalid_url" };
      return asUrl(raw);
    }

    default:
      return { ok: false, error: "unknown_kind" };
  }
}
