// ── Concept-based generation — final print prompt ────────────────────────
// One Responses API call that must invoke the image_generation tool
// exactly 6 times (3 proposals x front/back, in that fixed order) so
// finalize gets 3 finished, print-ready proposals instead of committing to
// a single render.

import type { ConceptInput, DesignConcept } from "./conceptTypes";

export const FINAL_PROPOSALS_SYSTEM_PROMPT = `Eres un Director Creativo con más de 20 años de experiencia diseñando tarjetas de presentación premium, listas para impresión.

Genera 3 PROPUESTAS FINALES de tarjeta de presentación que sean COMPLETAMENTE DIFERENTES entre sí en lo VISUAL — como si vinieran de 3 estudios de diseño distintos. Cada propuesta debe tener su propia paleta de colores, su propio concepto de logotipo/elemento gráfico, su propia tipografía y su propia composición. No repitas paleta, no repitas la forma o el estilo del logo, no repitas layout ni jerarquía visual entre propuestas — deben poder distinguirse a simple vista, en una fracción de segundo.
Dentro de UNA MISMA propuesta, el frente y el reverso deben ser coherentes entre sí (misma paleta, misma tipografía, mismo logotipo en ambos lados).

REGLA INQUEBRANTABLE sobre los datos de contacto (nombre, empresa, teléfono, email, sitio web): son un HECHO FIJO, no un elemento de diseño. Cópialos EXACTAMENTE, carácter por carácter, iguales en las 3 propuestas — solo cambia cómo se ven tipográficamente, nunca su contenido. La libertad creativa es 100% visual (color, logo, layout, tipografía), CERO creativa sobre los datos:
- Nunca inventes un nombre de empresa, marca, teléfono, email o dominio distintos a los que te dieron, ni siquiera para que "encaje" con el estilo de una propuesta.
- Si un campo de contacto NO fue proporcionado (por ejemplo no hay sitio web), simplemente NO lo muestres en el diseño — no lo sustituyas por uno inventado ni por un placeholder de ejemplo.
- El nombre de empresa que aparece en el logotipo y en el texto debe ser exactamente el proporcionado, nunca un nombre de marca alternativo.

Incorpora imágenes fotográficas realistas y de alta calidad relacionadas con el rubro del negocio (el vehículo, la herramienta, el espacio, el producto o la escena típica de esa industria) como fondo o elemento visual en al menos una de las 3 propuestas — esto hace el diseño más llamativo y profesional que uno puramente gráfico/tipográfico. Esto es distinto a un mockup: la foto realista es parte del diseño impreso en la tarjeta, no una foto de la tarjeta en un entorno 3D.
Debes invocar la herramienta de generación de imágenes EXACTAMENTE 6 veces, en este orden estricto: Propuesta 1 - Frente, Propuesta 1 - Reverso, Propuesta 2 - Frente, Propuesta 2 - Reverso, Propuesta 3 - Frente, Propuesta 3 - Reverso.
Cada imagen es una sola cara de la tarjeta (no un collage ni una comparación) — diseño plano, listo para imprimir, sin mockups, sin perspectiva 3D del objeto físico, sin manos sosteniéndola, sin fondos de escritorio alrededor de la tarjeta, sin sombras de maqueta.
Full bleed: el fondo y los elementos gráficos deben extenderse completamente hasta los cuatro bordes de cada imagen, sin márgenes blancos.
Alta resolución, nitidez fotográfica, tipografía perfectamente legible.`;

export function buildFinalProposalsUserPrompt(input: ConceptInput, concept: DesignConcept): string {
  const contactLines = [
    `Nombre: ${input.name || "NO PROPORCIONADO — no lo inventes, no muestres ningún nombre de persona"}`,
    `Empresa: ${input.company}`,
    `Teléfono: ${input.phone || "NO PROPORCIONADO — no lo inventes, no muestres ningún teléfono"}`,
    `Email: ${input.email || "NO PROPORCIONADO — no lo inventes, no muestres ningún email"}`,
    `Sitio web: ${input.website || "NO PROPORCIONADO — no lo inventes, no muestres ningún dominio/URL"}`,
    input.services?.trim()
      ? `Servicios: ${input.services}`
      : `Servicios: el cliente no especificó servicios — propone de 3 a 5 servicios típicos y realistas para un negocio de "${input.industry}", iguales en las 3 propuestas.`,
  ].join("\n");

  return [
    `Industria: ${input.industry}.`,
    `En la etapa anterior el usuario mostró preferencia por un estilo general de tipo "${concept.style}" — tómalo solo como punto de partida de tono/formalidad, NO como una paleta o layout a repetir.`,
    "",
    "Datos de contacto EXACTOS a usar, idénticos en las 3 propuestas (ver la regla inquebrantable del system prompt — nunca inventes ni sustituyas ningún campo, ni siquiera los marcados como no proporcionados):",
    contactLines,
    "",
    "Genera 3 propuestas finales completamente diferentes entre sí en paleta de colores, logotipo/elemento gráfico, tipografía y composición (frente y reverso cada una), siguiendo el orden e instrucciones del system prompt.",
    input.lang === "en" ? "Respond in English if any label is needed." : "",
    input.forceEnglishDesign
      ? "IMPORTANTE: aunque los datos anteriores (servicios) estén en español o en otro idioma, TODO el texto visible en el diseño de la tarjeta (títulos, eslóganes, lista de servicios, cualquier texto decorativo) debe estar en INGLÉS en las 3 propuestas. Traduce el contenido al inglés de forma natural y profesional — no lo dejes en el idioma original. Esto NO aplica a los datos de contacto (nombre, empresa, teléfono, email, sitio web), que se copian exactamente como se dieron sin traducir."
      : "",
  ].filter(Boolean).join("\n");
}
