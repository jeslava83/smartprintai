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
 * We draw the whole module — panel, border and code — rather than asking the
 * model for a frame and dropping the code into it. That split failed in
 * practice: the model placed its frame wherever it liked while the code went
 * to fixed coordinates, so they landed apart. Nothing here can drift, because
 * one piece of code decides every position.
 */
const PLATE_PAD = 26;
const PLATE = QR_SIZE_PX + PLATE_PAD * 2;
/**
 * Distance from the file edge. SAFETY_PX (75) is the *minimum* legal inset,
 * and sitting exactly on it reads as crammed against the edge — which is how
 * the first printed proof looked. This adds breathing room on top of it.
 */
const QR_INSET = SAFETY_PX + 45;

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

/** Guards against a palette value that would leave the border invisible. */
function safeAccent(accent?: string | null): string {
  return accent && /^#[0-9a-fA-F]{6}$/.test(accent) ? accent : "#111111";
}

/**
 * Picks the calmest corner to sit in, instead of always taking the
 * bottom-right.
 *
 * The prompt asks the model to leave that corner clear, and the model does
 * not always comply — one proof came back with the model's own QR *and* a
 * label there, so ours landed on top of both and buried a service line.
 * Prompts are a request; this is the check. Standard deviation over each
 * candidate is a good proxy for "busy": flat background scores near zero,
 * anything with text, icons or edges scores high.
 */
async function pickQuietCorner(backPng: Buffer): Promise<{ left: number; top: number }> {
  const candidates = [
    { left: BLEED_W - QR_INSET - PLATE, top: BLEED_H - QR_INSET - PLATE }, // bottom-right
    { left: QR_INSET, top: BLEED_H - QR_INSET - PLATE },                   // bottom-left
    { left: BLEED_W - QR_INSET - PLATE, top: QR_INSET },                   // top-right
    { left: QR_INSET, top: QR_INSET },                                     // top-left
  ];

  let best = candidates[0];
  let bestScore = Infinity;
  for (const c of candidates) {
    try {
      // The crop has to be materialised first: sharp's stats() reports on the
      // *input* image, so measuring straight off the pipeline returns the
      // whole card's numbers and every candidate scores identically.
      const region = await sharp(backPng)
        .extract({ left: c.left, top: c.top, width: PLATE, height: PLATE })
        .toBuffer();
      const { channels } = await sharp(region).stats();
      // Mean of per-channel stdev. Averaging keeps a single loud channel
      // (say a saturated red logo) from dominating the comparison.
      const score = channels.reduce((sum, ch) => sum + ch.stdev, 0) / channels.length;
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    } catch {
      // A candidate that can't be measured simply doesn't win.
    }
  }
  return best;
}

/**
 * Draws the complete QR module on the back of the card: a rounded white panel
 * with a border in the design's own accent colour, and the code centred
 * inside it. Lands in whichever corner the artwork leaves quietest, always
 * comfortably inside the safety area.
 *
 * @param accent hex from the chosen concept's palette, so the module belongs
 *   to the design instead of looking bolted on. Falls back to near-black.
 */
export async function compositeQrOntoBack(
  backPng: Buffer,
  qrUrl: string,
  accent?: string | null
): Promise<Buffer> {
  const qr = await renderQrPng(qrUrl);
  const stroke = safeAccent(accent);

  const { left, top } = await pickQuietCorner(backPng);

  // Soft shadow lifts the module off busy artwork; the accent border ties it
  // to the palette. Both are drawn here so nothing depends on the model.
  const plate = Buffer.from(
    `<svg width="${PLATE}" height="${PLATE}" xmlns="http://www.w3.org/2000/svg">
       <defs>
         <filter id="s" x="-25%" y="-25%" width="150%" height="150%">
           <feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#000000" flood-opacity="0.28"/>
         </filter>
       </defs>
       <rect x="6" y="6" width="${PLATE - 12}" height="${PLATE - 12}" rx="26" ry="26"
             fill="#ffffff" stroke="${stroke}" stroke-width="7" filter="url(#s)"/>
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
 * The model reserves the space; we draw everything that goes in it.
 *
 * An earlier version asked the model for a decorative frame and dropped the
 * code inside — it landed outside the frame, because the model chose its own
 * position while the code went to fixed coordinates. Reserving a clean area
 * is the only instruction a layout model can follow reliably.
 */
export const QR_RESERVED_AREA_PROMPT = [
  "CÓDIGO QR EN EL REVERSO — ESPACIO RESERVADO:",
  "Este diseño llevará un código QR real, impreso encima después. Tu trabajo es dejarle sitio y componer alrededor de él, no dibujarlo.",
  "Deja la ESQUINA INFERIOR DERECHA del reverso completamente limpia: un área cuadrada de aproximadamente el 22% del ancho de la tarjeta, separada del borde.",
  "En esa zona NO pongas texto, ni logotipo, ni iconos, ni líneas, ni marcos, ni recuadros, ni detalles gráficos importantes. Fondo liso o una zona tranquila del diseño.",
  "NO dibujes un código QR, ni un recuadro para él, ni cuadritos, píxeles o mosaicos que lo imiten. El módulo completo (marco incluido) se imprime encima; cualquier cosa que dibujes ahí chocaría visualmente con él.",
  "Compón el resto del reverso equilibrado con ese hueco: distribuye textos y elementos como si ese espacio estuviera ocupado, para que el resultado final se vea intencional y no descentrado.",
].join("\n");
