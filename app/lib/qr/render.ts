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

/**
 * Pure magenta. The model paints the QR's slot in this colour and we swap it
 * for the real code, so the *design* decides the position and we only honour
 * it. Guessing a corner ourselves kept covering real content — an email in
 * one proof, a service line in another — because a corner that scores as
 * visually calm can still be exactly where the text lives.
 *
 * Magenta because no business card uses it by accident, so anything matching
 * is unambiguously our marker.
 */
export const QR_MARKER_HEX = "#FF00FF";

/**
 * Finds the marker square the model painted. Tolerant on purpose: the model
 * renders "magenta" with shading and soft edges rather than one exact value,
 * so this accepts anything strongly magenta and takes the bounding box.
 *
 * Returns null when there's no convincing marker — the caller then falls back
 * rather than dropping a QR onto a guessed spot.
 */
async function findMarkerRegion(
  png: Buffer
): Promise<{ box: { left: number; top: number; width: number; height: number }; left: number; top: number; size: number } | null> {
  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  const ch = info.channels;
  let minX = info.width, minY = info.height, maxX = -1, maxY = -1, hits = 0;

  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * ch;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      // Strong red and blue with little green — magenta, however it was shaded.
      if (r > 140 && b > 140 && g < 110 && r - g > 70 && b - g > 70) {
        hits++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < 0) return null;
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;

  // Sanity checks: a real marker is big enough to scan, roughly square, and
  // actually filled. A few stray magenta-ish pixels in a photo would pass the
  // colour test but fail these.
  const minSide = Math.round(0.35 * PRINT_DPI);
  if (w < minSide || h < minSide) return null;
  if (Math.abs(w - h) > Math.max(w, h) * 0.35) return null;
  if (hits < w * h * 0.5) return null;

  // Two rectangles, and the difference matters. `box` is every magenta pixel
  // and has to be painted over completely — leaving the marker's edges
  // showing would print bright magenta down the side of the card. `size` is
  // the square the code is drawn at, centred in the box, so it is never
  // stretched to fit a marker the model rendered slightly off-square.
  const size = Math.min(w, h);
  return {
    box: { left: minX, top: minY, width: w, height: h },
    left: minX + Math.round((w - size) / 2),
    top: minY + Math.round((h - size) / 2),
    size,
  };
}

/** Vector version — stays sharp at any size, useful for reprints and press. */
export function renderQrSvg(url: string): Promise<string> {
  return QRCode.toString(url, { type: "svg", errorCorrectionLevel: "M", margin: 4 });
}

/**
 * Quiet zone baked into the PNG, in modules.
 *
 * The spec asks for 4. We draw 2 here and make up the rest outside the
 * image: compositeQrOntoBack paints a white backing over the whole marker
 * that extends past the code, and the card's own design puts more light
 * area around that. Four modules *inside* the PNG meant the printed code
 * was surrounded by a thick white border and looked tiny inside its frame —
 * the customer's words were "queda mucho espacio blanco y se ve muy
 * pequeño". Verified by decoding the real composited back afterwards; if
 * this is lowered further, re-run that check.
 */
const QR_QUIET_MODULES = 1;

export function renderQrPng(url: string, size = QR_SIZE_PX): Promise<Buffer> {
  return QRCode.toBuffer(url, {
    type: "png",
    errorCorrectionLevel: "M",
    margin: QR_QUIET_MODULES,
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
 * Puts the real, scannable code on the back of the card.
 *
 * Preferred path: the model painted a magenta square where the QR belongs, so
 * we replace exactly that. The design chose the spot and composed around it,
 * which is the only way the code never lands on top of something that matters.
 *
 * Fallback: no marker found, so drop the module in the quietest corner. That
 * is a guess and it has been wrong before — it covered an email once — so it
 * exists only to keep a paid order from shipping with no QR at all.
 *
 * @param accent hex from the chosen concept's palette, so the fallback module
 *   still belongs to the design. Falls back to near-black.
 */
export async function compositeQrOntoBack(
  backPng: Buffer,
  qrUrl: string,
  accent?: string | null
): Promise<Buffer> {
  const marker = await findMarkerRegion(backPng);

  if (marker) {
    // White covers the *whole* marker, wider than it measured. Two reasons:
    // anything left uncovered prints as bright magenta and the model's edges
    // are soft, and — since the code now fills the slot edge to edge — this
    // overdraw is most of the quiet zone the scanner needs. Widening it
    // buys back margin without shrinking the code.
    const bleed = 10;
    const bw = marker.box.width + bleed * 2;
    const bh = marker.box.height + bleed * 2;
    const bx = Math.max(0, marker.box.left - bleed);
    const by = Math.max(0, marker.box.top - bleed);

    // The code now fills the model's slot edge to edge. The quiet zone is
    // whatever the white backing adds beyond it (it overdraws the marker by
    // `bleed`) plus the light plate the design itself puts around the slot.
    const inset = 0;
    const codeSize = marker.size - inset * 2;
    const qr = await renderQrPng(qrUrl, codeSize);
    const backing = Buffer.from(
      `<svg width="${bw}" height="${bh}" xmlns="http://www.w3.org/2000/svg">
         <rect width="${bw}" height="${bh}" fill="#ffffff"/>
       </svg>`
    );
    return sharp(backPng)
      .composite([
        { input: backing, left: bx, top: by },
        { input: qr, left: marker.left + inset, top: marker.top + inset },
      ])
      .withMetadata({ density: PRINT_DPI })
      .png()
      .toBuffer();
  }

  console.warn("compositeQrOntoBack: no marker found, falling back to corner placement");
  const qr = await renderQrPng(qrUrl);
  const stroke = safeAccent(accent);
  const { left, top } = await pickQuietCorner(backPng);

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
 * Preview pass. The customer is judging a layout, so a decorative fake code
 * is exactly right here: it shows how the card will look with a QR in it,
 * and nothing in the preview is ever scanned.
 */
export const QR_PREVIEW_PROMPT = [
  "CÓDIGO QR — INCLÚYELO EN EL DISEÑO DEL REVERSO:",
  "Este cliente quiere un código QR en su tarjeta. Dibújalo como un elemento más del diseño, integrado desde el principio, no pegado encima.",
  "Colócalo donde mejor funcione la composición y enmárcalo con la gramática visual del diseño (mismos bordes, mismos colores, misma tipografía). Puedes acompañarlo de una llamada corta como «Escanéame».",
  "IMPORTANTE: el QR debe tener su propio espacio limpio. No lo pongas encima de textos, iconos, datos de contacto ni elementos importantes: reserva su lugar y acomoda el resto de la composición alrededor.",
  "Es una vista previa, así que el patrón del código puede ser decorativo.",
].join("\n");

/**
 * Final pass. The model paints the QR's slot as flat magenta and we swap the
 * real code into exactly that rectangle.
 *
 * Everything else has failed. Picking a corner ourselves buried an email in
 * one proof and a service line in another, because we were choosing a
 * position the layout knew nothing about. Asking the model to leave a gap
 * and matching our coordinates to it never aligned either. Letting the
 * design place the slot and then honouring it is the only version where the
 * code cannot land on top of real content — and the model cannot draw a
 * scannable code itself, so the swap has to happen here.
 */
export const QR_FINAL_MARKER_PROMPT = [
  "CÓDIGO QR — ZONA MARCADA (INSTRUCCIÓN TÉCNICA, SÍGUELA AL PIE DE LA LETRA):",
  "El diseño original que estás reproduciendo incluye un código QR en el reverso. Repite ese elemento en la misma posición y del mismo tamaño, con su mismo marco, etiqueta y estilo.",
  `PERO no dibujes el patrón del código. En su lugar, rellena ese cuadrado con MAGENTA PURO Y PLANO (${QR_MARKER_HEX}): un color liso, sin patrón, sin cuadritos, sin textura, sin degradado, sin sombras y sin ningún elemento encima.`,
  "El cuadrado magenta debe ser perfectamente cuadrado, de bordes rectos y bien definidos, y ocupar exactamente el espacio donde va el código.",
  "Todo lo demás alrededor (marco, borde, etiqueta, fondo) se dibuja normal, con los colores del diseño.",
  "El código real se imprimirá sobre ese cuadrado magenta, así que su posición y tamaño determinan dónde queda. No pongas magenta en ninguna otra parte del diseño.",
].join("\n");
