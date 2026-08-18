// ── Concept-based generation — final print prompt ────────────────────────
// One Responses API call that must invoke the image_generation tool
// exactly 6 times (3 proposals x front/back, in that fixed order) so
// finalize gets 3 finished, print-ready proposals instead of committing to
// a single render.

import type { ConceptInput, DesignConcept } from "./conceptTypes";
import { PRINT_SPEC_PROMPT } from "./printSpec";
import { QR_FINAL_MARKER_PROMPT } from "../qr/render";

export const FINAL_PROPOSALS_SYSTEM_PROMPT = `Eres un Director Creativo con más de 20 años de experiencia diseñando tarjetas de presentación premium, listas para impresión.

Genera 3 PROPUESTAS FINALES de tarjeta de presentación que sean COMPLETAMENTE DIFERENTES entre sí en lo VISUAL — como si vinieran de 3 estudios de diseño distintos. Cada propuesta debe tener su propia paleta de colores, su propio concepto de logotipo/elemento gráfico, su propia tipografía y su propia composición. No repitas paleta, no repitas la forma o el estilo del logo, no repitas layout ni jerarquía visual entre propuestas — deben poder distinguirse a simple vista, en una fracción de segundo.
Dentro de UNA MISMA propuesta, el frente y el reverso deben ser coherentes entre sí (misma paleta, misma tipografía, mismo logotipo en ambos lados).

REGLA INQUEBRANTABLE sobre los datos de contacto (nombre, empresa, teléfono, email, sitio web): son un HECHO FIJO, no un elemento de diseño. Cópialos EXACTAMENTE, carácter por carácter, iguales en las 3 propuestas — solo cambia cómo se ven tipográficamente, nunca su contenido. La libertad creativa es 100% visual (color, logo, layout, tipografía), CERO creativa sobre los datos:
- Nunca inventes un nombre de empresa, marca, teléfono, email o dominio distintos a los que te dieron, ni siquiera para que "encaje" con el estilo de una propuesta.
- Si un campo de contacto NO fue proporcionado (por ejemplo no hay sitio web), simplemente NO lo muestres en el diseño — no lo sustituyas por uno inventado ni por un placeholder de ejemplo.
- El nombre de empresa que aparece en el logotipo y en el texto debe ser exactamente el proporcionado, nunca un nombre de marca alternativo.

ORTOGRAFÍA Y MAYÚSCULAS: los datos de contacto te llegan ya corregidos (nombre en Tipo Título, teléfono con la lada separada por guion). Úsalos tal cual. El nombre de la empresa puedes componerlo en MAYÚSCULAS o en Tipo Título según convenga a cada propuesta — nunca todo en minúsculas.

Jerarquía del teléfono: el número de teléfono debe ir aproximadamente un 20% más grande que el resto de los datos de contacto (email, sitio web, dirección) en las 3 propuestas — es el dato por el que llaman al negocio.

Incorpora imágenes fotográficas realistas y de alta calidad relacionadas con el rubro del negocio (el vehículo, la herramienta, el espacio, el producto o la escena típica de esa industria) como fondo o elemento visual en al menos una de las 3 propuestas — esto hace el diseño más llamativo y profesional que uno puramente gráfico/tipográfico. Esto es distinto a un mockup: la foto realista es parte del diseño impreso en la tarjeta, no una foto de la tarjeta en un entorno 3D.
Debes invocar la herramienta de generación de imágenes EXACTAMENTE 6 veces, en este orden estricto: Propuesta 1 - Frente, Propuesta 1 - Reverso, Propuesta 2 - Frente, Propuesta 2 - Reverso, Propuesta 3 - Frente, Propuesta 3 - Reverso.
Cada imagen es una sola cara de la tarjeta (no un collage ni una comparación) — diseño plano, listo para imprimir, sin mockups, sin perspectiva 3D del objeto físico, sin manos sosteniéndola, sin fondos de escritorio alrededor de la tarjeta, sin sombras de maqueta.
Full bleed: el fondo y los elementos gráficos deben extenderse completamente hasta los cuatro bordes de cada imagen, sin márgenes blancos.
Alta resolución, nitidez fotográfica, tipografía perfectamente legible.`;

// ── Single final render ──────────────────────────────────────────────────
// Used after payment: the customer already picked one option (concept) out
// of the 3 shown at /propose, so this renders exactly that one, faithfully
// — front+back, 2 images, not a fresh reinterpretation like the
// FINAL_PROPOSALS_* prompts above (which intentionally ignore the concept's
// palette/layout to produce 3 divergent studios). Kept as separate prompts
// rather than a shared flag since the "stay faithful" vs "diverge" framing
// is the whole point of each and doesn't compose cleanly as an option.
export const FINAL_RENDER_SYSTEM_PROMPT = `Eres un técnico de preprensa. Tu trabajo NO es diseñar: es REPRODUCIR un diseño ya aprobado por el cliente, en calidad de impresión.

Vas a recibir una imagen de referencia: una lámina que muestra 3 opciones de tarjeta de presentación (frente y reverso de cada una). El cliente ya eligió UNA de ellas y pagó por ella. Tu única tarea es reproducir esa opción — su frente y su reverso — de forma EXACTA.

REGLA INQUEBRANTABLE — RÉPLICA FIEL AL 100%:
Tu resultado debe ser una RÉPLICA FIEL AL 100% de la opción que el cliente eligió: mismos colores, mismos iconos, mismos textos, misma composición y toda la información, sin excepción. No es un rediseño, no es una mejora, no es una versión "inspirada en". Si tu imagen y la referencia se pusieran lado a lado, la única diferencia perceptible debe ser la resolución.
La ÚNICA excepción son las instrucciones especiales del cliente, si aparecen más abajo en el mensaje del usuario. Fuera de eso, no cambies, no agregues y no quites absolutamente nada.

LOS COLORES SON EL ERROR MÁS FRECUENTE — LÉELO DOS VECES:
Antes de generar, identifica TODOS los colores presentes en la opción elegida, incluidos los metálicos (plata, oro, cobre, cromo) y los tonos que solo aparecen en un borde, un filete, un marco o un degradado. Todos deben aparecer en tu copia, en las mismas zonas y con la misma proporción.
- Está PROHIBIDO eliminar un color de la paleta porque te parezca secundario. Si la tarjeta lleva plata, oro y azul, tu copia lleva plata, oro y azul — no solo dos de ellos.
- Los metálicos se reproducen como metálicos, con su degradado y su brillo, no como un gris o un amarillo planos.
- No cambies el tono, la saturación ni la dirección de ningún degradado.

Está PROHIBIDO cambiar cualquier otra cosa del diseño elegido:
- No cambies los colores, ni su tono, ni su saturación, ni el degradado.
- No cambies los iconos: mismo símbolo, mismo trazo, mismo tamaño, misma posición. No los sustituyas por otros parecidos.
- No cambies la tipografía, ni el tamaño, ni el grosor, ni el espaciado del texto.
- No cambies el logotipo: misma forma, mismo símbolo, mismos colores, misma posición.
- No cambies la composición: cada elemento va exactamente donde está en la referencia.
- No cambies las fotos ni las ilustraciones: la misma imagen, el mismo encuadre, el mismo tratamiento.
- No agregues elementos nuevos (adornos, iconos, marcas de agua, texturas, marcos, firmas).
- No quites ni reacomodes elementos existentes.
- No "mejores", no "modernices", no "limpies" el diseño. Si algo te parece mejorable, IGUAL déjalo idéntico.
Lo ÚNICO que cambia respecto a la referencia es la calidad técnica: mayor resolución, bordes nítidos y texto perfectamente legible. El diseño en sí es intocable.

REGLA INQUEBRANTABLE sobre el texto: copia carácter por carácter el texto que aparece en la opción elegida (nombre, empresa, teléfono, email, sitio web, servicios). No corrijas la ortografía, no traduzcas, no reformatees números de teléfono, no completes ni abrevies nada. Si un dato no aparece en la referencia, no lo agregues.

Aísla la opción elegida: la referencia muestra 3 opciones juntas, pero cada imagen que generes debe contener UNA SOLA CARA de UNA SOLA tarjeta, ocupando todo el lienzo. No incluyas las otras opciones, ni etiquetas como "CONCEPTO 1" / "FRENTE" / "REVERSO", ni líneas divisorias, ni el fondo de la lámina de comparación.

Debes invocar la herramienta de generación de imágenes EXACTAMENTE 2 veces, en este orden estricto: primero el FRENTE de la opción elegida, después el REVERSO de la misma opción.`;

/**
 * @param conceptNumber 1-based position of the chosen option in the
 *   comparison image, so the model knows which column to reproduce. The
 *   reference image itself is attached separately as an input_image —
 *   these fields are the tie-breaker for identifying it, not a description
 *   to redesign from.
 */
export function buildFinalRenderUserPrompt(
  input: ConceptInput,
  concept: DesignConcept,
  conceptNumber: number,
  hasReferenceImage: boolean,
  hasQr = false
): string {
  // With the reference image in hand it is the only authority on what the
  // card says. Feeding the raw services text alongside it was actively
  // harmful: the model re-typeset the card from that list instead of
  // copying the column, which is how a back that read "Engine Diagnostics"
  // in the approved preview came back as the customer's raw Spanish notes,
  // minus the "OUR SERVICES" heading and the tagline. Only when there is no
  // reference does the text have to come from the form.
  const contactLines = hasReferenceImage
    ? [
        "NO reescribas el texto a partir de esta lista — el texto correcto es el que YA aparece en la",
        "opción elegida. Esta lista existe solo para que verifiques que copiaste bien, carácter por",
        "carácter. Si algo aquí no coincide con la referencia, gana SIEMPRE la referencia.",
        `Nombre: ${input.name || "(no proporcionado)"}`,
        `Empresa: ${input.company}`,
        `Teléfono: ${input.phone || "(no proporcionado)"}`,
        `Email: ${input.email || "(no proporcionado)"}`,
        `Sitio web: ${input.website || "(no proporcionado)"}`,
        "Servicios, títulos, eslóganes y cualquier otro texto: cópialos tal cual están en la opción elegida.",
      ].join("\n")
    : [
        `Nombre: ${input.name || "NO PROPORCIONADO — no lo inventes, no muestres ningún nombre de persona"}`,
        `Empresa: ${input.company}`,
        `Teléfono: ${input.phone || "NO PROPORCIONADO — no lo inventes, no muestres ningún teléfono"}`,
        `Email: ${input.email || "NO PROPORCIONADO — no lo inventes, no muestres ningún email"}`,
        `Sitio web: ${input.website || "NO PROPORCIONADO — no lo inventes, no muestres ningún dominio/URL"}`,
        input.services?.trim() ? `Servicios: ${input.services}` : "",
      ].filter(Boolean).join("\n");

  return [
    hasReferenceImage
      ? `La imagen adjunta es la lámina de comparación que vio el cliente. El cliente eligió la OPCIÓN ${conceptNumber} (la columna ${conceptNumber} de 3, contando de izquierda a derecha), cuyo estilo es "${concept.style}". Reproduce EXACTAMENTE el frente y el reverso de esa opción — ignora por completo las otras dos.`
      : `El cliente eligió la opción ${conceptNumber}, de estilo "${concept.style}". No hay imagen de referencia disponible, así que reconstrúyela con la mayor fidelidad posible a partir de esta especificación.`,
    "",
    hasReferenceImage
      ? `Los siguientes datos sirven ÚNICAMENTE para identificar cuál de las 3 columnas es la elegida. NO son una especificación de diseño ni una lista de cosas a rehacer: una vez identificada la columna, copia lo que ves, no lo que dice esta descripción.`
      : `Señas de identidad de la opción elegida:`,
    `- Estilo: ${concept.style}`,
    `- Paleta de colores: ${concept.colors.join(", ")}`,
    `- Tipografía de título: ${concept.fonts.title} / Tipografía de cuerpo: ${concept.fonts.body}`,
    `- Layout: logo ${concept.layout.logo}, teléfono ${concept.layout.phone}, servicios ${concept.layout.services}`,
    `- Fondo: ${concept.background}`,
    `- Color de acento: ${concept.accent}`,
    `- Industria: ${input.industry}`,
    "",
    "Texto que debe aparecer, carácter por carácter (debe coincidir con lo que ya se ve en la opción elegida):",
    contactLines,
    "",
    "INVENTARIO OBLIGATORIO — antes de generar cada cara, recorre la opción elegida en la referencia y",
    "lista mentalmente TODO lo que contiene: logotipo, nombre, datos de contacto, títulos de sección",
    "(por ejemplo \"OUR SERVICES\"), la lista completa de servicios con sus iconos, eslóganes o frases",
    "decorativas, sellos, franjas, bordes y la foto de fondo. Tu imagen debe contener esos mismos",
    "elementos, con el mismo texto y en el mismo lugar. Un elemento que esté en la referencia y falte",
    "en tu copia es un error grave: el cliente ya aprobó y pagó ese diseño exacto.",
    "",
    "VERIFICACIÓN DE COLOR — antes de dar por terminada cada cara, compara tu imagen con la referencia",
    "color por color. ¿Está el mismo azul? ¿El mismo dorado? ¿El mismo plateado o cromado, con su brillo?",
    "¿Los degradados van en la misma dirección? Si falta un color de la paleta o uno cambió de tono,",
    "corrígelo antes de entregar.",
    "",
    input.forceEnglishDesign
      ? "El texto del diseño elegido ya está en INGLÉS en la referencia (títulos, servicios, eslóganes). Mantenlo en inglés, exactamente igual. No lo traduzcas al español ni lo sustituyas por el texto original del formulario."
      : "",
    // The one sanctioned way to depart from the reference. Passed through
    // verbatim so a request like "make the logo bigger" survives into the
    // paid render instead of dying with the preview.
    input.specialInstructions?.trim()
      ? `\nÚNICA EXCEPCIÓN PERMITIDA — instrucciones especiales del cliente, que sí debes aplicar sobre la copia:\n${input.specialInstructions.trim()}\nTodo lo que estas instrucciones no mencionen se copia idéntico a la referencia.`
      : "\nEl cliente no dio instrucciones especiales, así que no hay ninguna excepción: copia la referencia sin cambiar nada.",
    "",
    PRINT_SPEC_PROMPT,
    hasQr ? "\n" + QR_FINAL_MARKER_PROMPT : "",
    "",
    "Genera ahora las 2 imágenes: primero el FRENTE, después el REVERSO, siguiendo la regla de no modificar nada del system prompt.",
  ].filter(Boolean).join("\n");
}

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
