// ── Design Engine — Stages 3 & 4 ────────────────────────────────────────
// Static constants. Stage 3 rules are never optional; Stage 4 is the
// canonical field order by visual weight, used to build the hierarchy
// instruction inside the master prompt.

export const UNIVERSAL_RULES: string[] = [
  "Uniform margins on all four sides — nothing crops or bleeds off the edge",
  "Generous white space — never cram elements together",
  "The logo is always the visual protagonist",
  "Clear, unambiguous visual hierarchy",
  "High contrast between text and background for legibility",
  "Maximum of two typefaces on the entire card",
  "Zero clipart, zero stock-photo look, zero generic cartoon mascots",
  "No exaggerated effects — no heavy bevels, no lens flares, no gratuitous glow",
  "Balanced composition — visual weight distributed intentionally, never lopsided",
  "Clean, uncluttered design",
  "Perfect alignment — every element sits on a shared grid",
  "Consistent element styling — icons, borders, and shadows share one visual language",
];

export const FORBIDDEN: string[] = [
  "Human faces, portraits, busts, or illustrated people of any kind",
  "Any watermark, badge, or caption such as 'AI Generated', 'Sample', 'Demo', 'Preview'",
  "Placeholder text like 'Lorem Ipsum' or fake numbers like '(555) 000-0000'",
  "A flat, single-color background with everything centered and no structure",
  "Text or icons touching or bleeding past the card edge",
  "More than two typefaces",
  "Generic stock clipart icons",
];

// Stage 4 — canonical field order by visual weight, top to bottom.
// NOTE on "QR": AI image models can't reliably generate a QR code that
// actually scans (they draw QR-looking noise, not real encoded data). If
// you want a working QR, generate it with a real QR library (e.g. `qrcode`
// npm package) and composite it onto the card in the frontend/print step —
// don't ask the image model to draw one.
export const FRONT_LAYOUT_ORDER = ["logo", "company", "name", "title", "contact", "qr", "cta"] as const;
export const BACK_LAYOUT_ORDER = ["logo_mark", "services", "tagline"] as const;
