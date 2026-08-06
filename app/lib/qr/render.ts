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
/**
 * Slim white backing behind the code. The model is told to leave that square
 * light and empty, but a design that ignores it would make the QR unreadable,
 * so this guarantees contrast. Kept tight and unstyled — the visible frame is
 * the model's job now, and a second border would read as a sticker.
 */
const PLATE_PAD = 8;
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
       <rect x="0" y="0" width="${PLATE}" height="${PLATE}" rx="10" ry="10" fill="#ffffff"/>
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

/**
 * Makes the QR read as part of the composition instead of a sticker.
 *
 * The split matters: the model designs the *housing* — a framed panel, a
 * label, colours drawn from the palette — and we drop the real, scannable
 * code into the empty middle of it. Asking the model to draw the code
 * itself produces a QR-shaped pattern with wrong modules that no camera
 * reads, which is the one failure that survives all the way to a printed
 * run of a thousand cards.
 */
export const QR_RESERVED_AREA_PROMPT = [
  "CÓDIGO QR — INTEGRACIÓN OBLIGATORIA EN EL REVERSO:",
  "Este diseño llevará un código QR real. No es un adorno pegado encima: debe verse como un elemento más de la composición, pensado desde el principio.",
  "Diseña, en la ESQUINA INFERIOR DERECHA del reverso, un módulo o panel que aloje el QR y que pertenezca visualmente al diseño:",
  "- Enmárcalo con la misma gramática visual del resto (mismos bordes, misma esquina redondeada, misma línea o bloque de color que ya usas).",
  "- Acompáñalo de una llamada corta y elegante, con la tipografía del diseño: «Escanéame», «Síguenos» o «Ver más», según encaje.",
  "- Equilibra la composición alrededor: el resto del contenido debe estar dispuesto como si ese módulo siempre hubiera estado ahí, no arrinconado para hacerle espacio.",
  "REGLA TÉCNICA INQUEBRANTABLE: el interior de ese módulo — el cuadrado donde irá el código — debe quedar COMPLETAMENTE VACÍO y de un color claro y liso (blanco o muy claro, sin degradados, sin textura, sin fotografía debajo, sin marca de agua).",
  "NO dibujes el código QR ni ningún patrón de cuadritos, píxeles o mosaico dentro de ese cuadrado. Déjalo liso. El código real se imprime encima, y cualquier cosa que dibujes ahí lo haría ilegible.",
].join("\n");
