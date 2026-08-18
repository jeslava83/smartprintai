// ── Concept-based generation — prompt builders ───────────────────────────
// Builds the system + user prompts and JSON schema described in
// SmartPrint_AI_OpenAI_Claude_Architecture.pdf: one call, 3 distinct
// concepts (front + back each) shown in a single comparison image, plus a
// structured JSON per concept.

import { QR_PREVIEW_PROMPT } from "../qr/render";
import type { ConceptInput } from "./conceptTypes";

export const CONCEPT_SYSTEM_PROMPT = `Eres un Director Creativo con más de 20 años de experiencia diseñando tarjetas de presentación premium.

Genera EXACTAMENTE 3 conceptos completamente diferentes para la misma tarjeta de presentación.
Cada concepto debe usar distinta paleta de colores, tipografía, composición, iconografía y jerarquía visual — no reutilices composiciones entre conceptos.
Cada concepto incluye FRENTE y REVERSO.
Entrega UNA sola imagen comparativa que muestre los tres conceptos lado a lado, cada uno con su frente y su reverso claramente visibles.
REGLA INQUEBRANTABLE sobre los datos de contacto (nombre, empresa, teléfono, email, sitio web): son un HECHO FIJO, no un elemento de diseño. Cópialos EXACTAMENTE, carácter por carácter, iguales en los 3 conceptos — lo único que puede cambiar entre conceptos es cómo se ven tipográficamente, jamás su contenido.
- Un teléfono se copia dígito por dígito, con la misma separación. No cambies la lada, no "normalices" el formato, no lo maquilles para que se vea mejor.
- Un email se copia carácter por carácter, con el mismo usuario y el mismo dominio. Nunca lo cambies a gmail, outlook u otro dominio distinto al que te dieron.
- Nunca uses un teléfono, email o dominio de ejemplo, de relleno o "de muestra", ni siquiera si el dato real te parece poco estético o incompleto.
- Si un campo de contacto NO fue proporcionado, simplemente NO lo muestres — no lo sustituyas por uno inventado.
Antes de entregar la imagen, verifica cada dato de contacto contra los que te dio el usuario. Un teléfono o un email inventado hace la tarjeta INSERVIBLE, aunque el diseño sea excelente.

Los servicios sí puedes completarlos tú cuando el usuario no los haya proporcionado (ver instrucciones del usuario más abajo).

Jerarquía del teléfono: el número de teléfono debe ir aproximadamente un 20% más grande que el resto de los datos de contacto (email, sitio web, dirección) en los 3 conceptos. Es el dato por el que llaman al negocio, así que debe leerse de un vistazo, sin competir con el nombre de la empresa.
Incorpora imágenes fotográficas realistas y de alta calidad relacionadas con el rubro del negocio (el vehículo, la herramienta, el espacio, el producto o la escena típica de esa industria) como fondo o elemento visual en al menos uno de los conceptos — esto hace el diseño más llamativo y profesional que uno puramente gráfico/tipográfico.
Diseño plano, listo para impresión: la tarjeta debe verse como el archivo final a imprimir, no como una foto de la tarjeta en el mundo real — sin perspectiva 3D del objeto físico, sin manos sosteniéndola, sin fondo de escritorio alrededor de la tarjeta, sin sombras de maqueta. Las imágenes fotográficas realistas mencionadas arriba van DENTRO del diseño impreso, no alrededor de él.
Además de la imagen, devuelve un JSON estructurado por cada uno de los 3 conceptos con: número de concepto, nombre de estilo, paleta de colores (hex), tipografías (título y cuerpo), disposición (posición del logo, teléfono, servicios), color de fondo y elemento de acento.`;

function langLine(lang?: "es" | "en") {
  return lang === "en"
    ? "Respond with concept style names and JSON string values in English."
    : "Responde con los nombres de estilo y los valores del JSON en español.";
}

export function buildConceptUserPrompt(input: ConceptInput, hasQr = false): string {
  const servicesLine = input.services?.trim()
    ? `Servicios: ${input.services}`
    : `Servicios: el cliente no especificó servicios — propone de 3 a 5 servicios típicos y realistas para un negocio de "${input.industry}".`;

  const lines = [
    "DATOS DE CONTACTO EXACTOS — cópialos carácter por carácter en los 3 conceptos (ver la regla inquebrantable del system prompt):",
    `Empresa: ${input.company}`,
    input.name ? `Nombre: ${input.name}` : null,
    input.phone ? `Teléfono: ${input.phone}` : null,
    input.email ? `Email: ${input.email}` : null,
    input.website ? `Sitio web: ${input.website}` : null,
    `Industria: ${input.industry}`,
    servicesLine,
    input.specialInstructions ? `Instrucciones especiales del cliente: ${input.specialInstructions}` : null,
    "",
    "Genera 3 conceptos completamente distintos entre sí (paleta, tipografía, composición, iconografía) apropiados para esta industria y marca.",
    "Recuerda: el teléfono va ~20% más grande que el email y el sitio web en los 3 conceptos.",
    "Muestra frente y reverso de cada propuesta en una sola imagen comparativa.",
    hasQr ? QR_PREVIEW_PROMPT : null,
    langLine(input.lang),
    input.forceEnglishDesign
      ? "IMPORTANTE: aunque los datos anteriores (servicios, instrucciones especiales) estén en español o en otro idioma, TODO el texto visible en el diseño de la tarjeta (títulos, eslóganes, lista de servicios, cualquier texto decorativo) debe estar en INGLÉS en los 3 conceptos. Traduce el contenido al inglés de forma natural y profesional — no lo dejes en el idioma original. Esto NO aplica a los datos de contacto (nombre, empresa, teléfono, email, sitio web), que se copian exactamente como se dieron sin traducir."
      : null,
  ].filter(Boolean);
  return lines.join("\n");
}

// Structured Outputs JSON schema for the Responses API `text.format`.
export const CONCEPTS_JSON_SCHEMA = {
  type: "object",
  properties: {
    concepts: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "object",
        properties: {
          concepto: { type: "integer" },
          style: { type: "string" },
          colors: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 4 },
          fonts: {
            type: "object",
            properties: { title: { type: "string" }, body: { type: "string" } },
            required: ["title", "body"],
            additionalProperties: false,
          },
          layout: {
            type: "object",
            properties: {
              logo: { type: "string" },
              phone: { type: "string" },
              services: { type: "string" },
            },
            required: ["logo", "phone", "services"],
            additionalProperties: false,
          },
          background: { type: "string" },
          accent: { type: "string" },
        },
        required: ["concepto", "style", "colors", "fonts", "layout", "background", "accent"],
        additionalProperties: false,
      },
    },
  },
  required: ["concepts"],
  additionalProperties: false,
} as const;
