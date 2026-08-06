// ── Print specification ──────────────────────────────────────────────────
// Numbers come straight off the printer's own template (finished 3.5x2in,
// with bleed 3.625x2.125in) at 400 DPI:
//
//   file (with bleed) 3.625 x 2.125 in -> 1450 x 850 px
//   cut line (trim)   3.5   x 2     in -> 1400 x 800 px  (25 px in per side)
//   safety area       3.25  x 1.75  in -> 1300 x 700 px  (75 px in per side)
//
// "Bleed" = the strip outside the cut line. The background must run all the
// way into it so a blade that drifts a hair never exposes white paper; it
// is sacrificial, so nothing meaningful may live there. The safety area is
// the opposite guarantee: everything that must survive the cut (text,
// logos, contact details) stays inside it.

import sharp from "sharp";

export const PRINT_DPI = 400;
export const BLEED_W = 1450;
export const BLEED_H = 850;
export const TRIM_W = 1400;
export const TRIM_H = 800;
/** Cut line inset from the file edge, per side. */
export const BLEED_PX = (BLEED_W - TRIM_W) / 2; // 25
/** Safety inset from the file edge, per side (0.125in inside the trim). */
export const SAFETY_PX = BLEED_PX + 50; // 75

/**
 * Normalises whatever OpenAI returned into the exact print deliverable:
 * 1450x850 px tagged 400 DPI.
 *
 * The model's output is a different aspect ratio (~1.75 vs 1.706), so this
 * scales to cover and centre-crops rather than squashing — a distorted card
 * is unusable, whereas the few pixels trimmed here land in the bleed strip
 * that gets cut off anyway. `withoutEnlargement` is deliberately NOT set:
 * if a smaller image ever comes back we still owe the printer a
 * correctly-sized file.
 */
export async function toPrintReadyPng(input: Buffer): Promise<Buffer> {
  return sharp(input)
    .resize(BLEED_W, BLEED_H, { fit: "cover", position: "centre" })
    .withMetadata({ density: PRINT_DPI })
    .png()
    .toBuffer();
}

/** The geometry rules, phrased for the image model. */
export const PRINT_SPEC_PROMPT = [
  `Formato de impresión obligatorio para cada cara:`,
  `- Proporción exacta 3.625 x 2.125 pulgadas (tarjeta estándar de 3.5 x 2 pulgadas más sangrado).`,
  `- SANGRADO: el fondo, las fotos y los bloques de color deben extenderse hasta el borde absoluto de la imagen por los cuatro lados, sin ningún margen blanco. La franja exterior (aprox. 2% del ancho) se recorta al cortar, así que ahí no puede haber nada importante.`,
  `- ÁREA DE SEGURIDAD: todo el texto, el logotipo y los datos de contacto deben quedar cómodamente dentro del 90% central de la imagen, lejos de los bordes, para que la cuchilla nunca los corte.`,
  `- Diseño plano listo para imprimir: sin mockups, sin perspectiva 3D, sin manos, sin sombras de maqueta, sin marcos ni bordes decorativos pegados al filo.`,
].join("\n");
