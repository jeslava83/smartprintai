// ── QR rendering and placement ───────────────────────────────────────────
// The QR is drawn programmatically and composited onto the finished back,
// never described to the image model. An image model cannot produce a
// scannable QR — it renders something QR-shaped whose modules are wrong,
// which looks right on screen and fails at every phone camera. Since these
// get printed a thousand at a time, that failure mode is unacceptable.

import QRCode from "qrcode";
import sharp from "sharp";
import { BLEED_W, BLEED_H, SAFETY_PX, PRINT_DPI } from "../design-engine/printSpec";

/** 0.6 in at 400 dpi. Comfortably above the ~0.4 in floor for reliable phone scans. */
export const QR_SIZE_PX = Math.round(0.6 * PRINT_DPI);
/** White plate behind the code so it scans regardless of the artwork under it. */
const PLATE_PAD = 14;
const PLATE = QR_SIZE_PX + PLATE_PAD * 2;

/** Vector version — stays sharp at any size, useful for reprints and press. */
export function renderQrSvg(url: string): Promise<string> {
  return QRCode.toString(url, { type: "svg", errorCorrectionLevel: "M", margin: 4 });
}

export function renderQrPng(url: string, size = QR_SIZE_PX): Promise<Buffer> {
  return QRCode.toBuffer(url, {
    type: "png",
    errorCorrectionLevel: "M",
    // Quiet zone. Below 4 modules scanners start failing, so this is not a
    // knob to shrink when space is tight.
    margin: 4,
    width: size,
    color: { dark: "#000000ff", light: "#ffffffff" },
  });
}

/**
 * Places the QR on the back of the card, bottom-right, fully inside the
 * safety area so the cut can never clip it.
 */
export async function compositeQrOntoBack(backPng: Buffer, qrUrl: string): Promise<Buffer> {
  const qr = await renderQrPng(qrUrl);

  const left = BLEED_W - SAFETY_PX - PLATE;
  const top = BLEED_H - SAFETY_PX - PLATE;

  const plate = Buffer.from(
    `<svg width="${PLATE}" height="${PLATE}" xmlns="http://www.w3.org/2000/svg">
       <rect x="0" y="0" width="${PLATE}" height="${PLATE}" rx="18" ry="18"
             fill="#ffffff" stroke="#00000022" stroke-width="2"/>
     </svg>`
  );

  return sharp(backPng)
    .composite([
      { input: plate, left, top },
      { input: qr, left: left + PLATE_PAD, top: top + PLATE_PAD },
    ])
    .withMetadata({ density: PRINT_DPI })
    .png()
    .toBuffer();
}

/** Where the artwork must stay clear, phrased for the image model. */
export const QR_RESERVED_AREA_PROMPT =
  "IMPORTANTE: en el REVERSO, deja la esquina inferior derecha visualmente despejada " +
  "(aproximadamente el 25% inferior derecho): sin texto, sin logotipo y sin detalles importantes ahí. " +
  "Un código QR real se colocará encima de esa zona después. " +
  "NO dibujes ningún código QR tú mismo, ni nada que se le parezca.";
