// ── Print-ready PDF export ───────────────────────────────────────────────
// Builds a 2-page PDF (front, back) from the final concept renders.
//
// Honesty note on the PDF spec's "2400×1200 px, 300 DPI, con sangrado":
// OpenAI's image models don't offer that exact size, and there's no way to
// mechanically add real bleed (extra printable margin) to an image that
// was never generated with those extra pixels. What we do instead:
//   - Generate at 1792×1024 (the closest supported size to a business
//     card's 1.75:1 ratio), which maps to ~512 DPI on a real 3.5×2in card
//     — comfortably above the 300 DPI floor the PDF asked for.
//   - Ask the model (in finalPrompt.ts) to design full-bleed: background
//     and graphics run to all four edges, so trimming the printed sheet
//     doesn't reveal white margins even without extra bleed pixels.
// If a print shop specifically requires a mechanical bleed margin (extra
// 0.125in of duplicated edge content beyond the trim line), that needs a
// real image-manipulation pass (e.g. edge-extend via sharp) — flagged here
// rather than silently faked.

import { PDFDocument } from "pdf-lib";

const CARD_WIDTH_IN = 3.5;
const CARD_HEIGHT_IN = 2;
const PT_PER_IN = 72;

async function fetchImageBytes(imageUrl: string): Promise<Uint8Array> {
  if (imageUrl.startsWith("data:")) {
    const base64 = imageUrl.split(",")[1] || "";
    return Uint8Array.from(Buffer.from(base64, "base64"));
  }
  const res = await fetch(imageUrl);
  if (!res.ok) throw new Error(`Could not fetch image for PDF export: ${imageUrl}`);
  return new Uint8Array(await res.arrayBuffer());
}

export async function buildCardPdf(frontImageUrl: string, backImageUrl: string): Promise<Uint8Array> {
  const [frontBytes, backBytes] = await Promise.all([
    fetchImageBytes(frontImageUrl),
    fetchImageBytes(backImageUrl),
  ]);

  const doc = await PDFDocument.create();
  const pageWidth = CARD_WIDTH_IN * PT_PER_IN;
  const pageHeight = CARD_HEIGHT_IN * PT_PER_IN;

  for (const bytes of [frontBytes, backBytes]) {
    const img = await doc.embedPng(bytes).catch(() => doc.embedJpg(bytes));
    const page = doc.addPage([pageWidth, pageHeight]);
    page.drawImage(img, { x: 0, y: 0, width: pageWidth, height: pageHeight });
  }

  return doc.save();
}

export function pdfBytesToDataUrl(bytes: Uint8Array): string {
  return `data:application/pdf;base64,${Buffer.from(bytes).toString("base64")}`;
}
