// ── Design Engine — Stage 7 ──────────────────────────────────────────────
// Deterministic template, not another LLM call: cheaper, faster, and far
// easier to debug than asking a model to write the prompt for the image
// model. Every section below is intentionally verbose — this is meant to
// read like a real creative-director brief, not a terse instruction list.

import type { CreativeBrief } from "./types";
import { getArtDirection } from "./content/artDirections";

export function buildMasterPrompt(brief: CreativeBrief, side: "front" | "back"): string {
  const { input, palette, typography, style, composition, layoutInstruction, textures, iconography, lighting, detailLevel, visualHierarchy, rules, forbidden } = brief;
  const dirNote = getArtDirection(style)?.note || "a polished, professional, market-appropriate treatment";
  const hierarchyLine = visualHierarchy.join(" → ");

  const contactBlock =
    side === "front"
      ? `
CONTACT INFORMATION — reproduce every character exactly, correctly spelled, nothing invented or altered:
★ Business name: "${input.company}" — this is the single largest, most visually dominant piece of text anywhere on the card, rendered as a fully designed logotype, never plain default-font text dropped onto the canvas
★ Representative name / title: "${input.name}"
★ Phone number, printed large and bold, with a small matching phone-icon badge directly beside it: "${input.phone || ""}"
★ Email address, with a small matching envelope-icon badge beside it: "${input.email || ""}"
${input.website ? `★ Website, with a small matching globe-icon badge beside it: "${input.website}"` : ""}
${input.socials ? `★ Social handles, rendered smaller and secondary, tucked near the bottom of the contact block: "${input.socials}"` : ""}
★ Call-to-action line, smaller than everything above it, sitting comfortably inside the safe margin, reproduced exactly as written: "${brief.cta}" — never a separate full-width bar fighting for space at the very bottom edge
`
      : `
SERVICES TO LIST — reproduce every single one below, spelled exactly right, each paired with its own small circular or rounded-square icon badge containing a simple line icon that visually matches that specific service, arranged in a tidy, evenly-spaced, aligned grid:
${input.services}
`;

  return `
You are the creative director at an elite branding agency with twenty years of experience designing print collateral for Fortune 500 clients, boutique studios, and everything in between. You have been commissioned to design the ${side === "front" ? "FRONT" : "BACK"} of a physical, print-ready business card for a real paying client, and this exact design will be sent directly to a commercial printer — there is no room for amateur mistakes, placeholder content, or the generic look that gives away "made by AI." Treat this brief with the same rigor you would bring to a five-figure client engagement, because that is exactly what it is standing in for.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PROJECT OVERVIEW
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Client: ${input.company}, operating in the ${input.industry} industry.
Design objective: ${brief.objective}
Target audience / client type this card needs to impress: ${brief.clientType}
Emotional register the finished piece must evoke on sight: ${brief.emotion}
Positioning: this is a ${detailLevel} execution, art-directed in the "${style}" direction, which means ${dirNote}. Every decision below — color, type, composition, texture — should reinforce that one direction consistently; nothing should feel like it wandered in from a different mood board.

Physical format: a horizontal 3.5 × 2 inch business card, ${side === "front" ? "FRONT" : "BACK"} side only. The output image is the full printable card face at that exact aspect ratio — there is no bleed area to sacrifice and nothing outside the frame, so every single pixel of the canvas matters and must be treated as final, intentional design surface.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
COLOR PALETTE — use exactly these colors, introduce nothing else
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Primary: ${palette.primary} — the dominant background or panel color that anchors the whole composition.
Secondary: ${palette.secondary} — the supporting panel color, used for the opposite half of the split composition or for secondary background areas.
Accent: ${palette.accent} — reserved deliberately for the logo highlight, icon badges, dividing lines, and the single most important call-to-action element. Use it sparingly and with intention so it draws the eye exactly where it should and nowhere else.
Neutral: ${palette.neutral} — reserved for body text and fine details wherever contrast against the primary or secondary panel demands a neutral tone instead of pure black or white.
Do not introduce any additional hues beyond these four. Do not apply gradients unless they blend strictly between these four colors, and even then only where it genuinely serves the design. The finished palette must read as disciplined and deliberate, never decorative or scattershot.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TYPOGRAPHY — a maximum of two typefaces, no exceptions
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Primary typeface, used for the business name and any large headline: styled in the spirit of ${typography.primary} — bold, confident, high-contrast letterforms that stay perfectly legible even at small sizes.
Secondary typeface, used for contact details, taglines, and small labels: styled in the spirit of ${typography.secondary} — clean and restrained, never competing with the primary typeface for attention, always in clear support of the hierarchy below it.
Every letterform must be crisp, correctly kerned, and perfectly spelled. Treat spelling accuracy as completely non-negotiable — a misspelled word, a garbled letterform, or a duplicated character is an automatic failure of this brief, no matter how good the rest of the composition looks.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
COMPOSITION & LAYOUT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Use this exact structural approach: ${composition}. This structure is mandatory, not a suggestion — a flat, single-color background with everything centered and no real compositional structure is an automatic failure of this brief; reject that instinct outright and rebuild the layout with genuine geometric intention instead.
Specific placement: ${layoutInstruction}
Within that structure, respect this visual hierarchy from most to least dominant, top to bottom: ${hierarchyLine}. Nothing further down that list may visually outweigh anything above it.
Maintain a uniform safe margin of at least 6% of the canvas width on every side — nothing may touch, crop, or bleed past any edge, including the bottom and right edges, which are historically the two zones most likely to get clipped in a dense layout. Before finalizing the composition, mentally trace that outer 6% margin band all the way around the canvas and confirm nothing crosses it, especially the very last line of text.
Leave generous, deliberate white space throughout. Professional print design breathes; cramming every element edge-to-edge against its neighbors is one of the fastest ways a design reads as amateur or AI-generated rather than agency-made.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
LOGO & ICONOGRAPHY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
The business name "${input.company}" must be rendered as a real, original, custom-designed logotype — not plain default-font text simply placed on the canvas. Pair it with a small industry-relevant object or symbol icon that is specific to ${input.industry}: the literal tools, shapes, or visual symbols of that trade, never a generic stock-clipart icon and, under absolutely no circumstance, an illustrated human figure, face, portrait, bust, or avatar of any kind. This is a corporate identity mark in the tradition of Nike, FedEx, or a genuine regional trade-company logo — pure typography plus one symbolic icon, nothing more, nothing borrowed from cartoon or mascot territory.
${iconography}
Every supporting icon on the card — the phone icon, the email icon, any service icons — must share one consistent visual language: identical line weight, identical corner radius, identical fill style, so the whole card reads as a single cohesive system rather than a scrapbook of mismatched clipart pulled from different sources.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TEXTURE, MATERIAL & LIGHTING
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Surface treatment: ${textures}. Any texture applied must stay subtle enough that it never competes with text legibility for a single moment — it exists purely as atmosphere, never as a distraction from the message.
Lighting and presentation: ${lighting}. Render the finished card as though it were photographed for a design portfolio: realistic material response, matte paper stock, a subtle sheen only on any metallic logo elements, and a soft, believable shadow beneath the card's edge — not a flat, lifeless vector export.
${contactBlock}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
NON-NEGOTIABLE RULES — every one of these applies to this design, without exception
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${rules.map((r) => `✓ ${r}`).join("\n")}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ABSOLUTELY FORBIDDEN — reject any of these outright before finishing
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${forbidden.map((f) => `✗ ${f}`).join("\n")}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FINAL QUALITY BAR
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
This must look like a finished, print-ready design file that a real client paid a real designer several hundred dollars to produce — not a template, not a rough mockup, not a "good enough for AI" placeholder. Every choice specified above, the palette, the typography pairing, the composition, the icon system, the lighting, must work together as one deliberate, cohesive piece of professional graphic design, with nothing feeling accidental or generic. Before considering this finished, review the entire canvas against every rule and every forbidden item listed above, and correct anything that violates them before rendering the final result.
`.trim();
}
