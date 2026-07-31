// ── Design Engine — Composition rules engine (2,800 combinations) ────────
// Four structural axes are combined to build a single composition
// instruction. 10 zones x 8 hierarchies x 5 margins x 7 dividers = 2,800
// distinct, coherent composition instructions — generated on demand from a
// compact, high-quality vocabulary rather than stored as 2,800 hand-typed
// near-duplicate sentences.

export const LAYOUT_ZONES: string[] = [
  "diagonal panel split, left 35-40% brand color cut by one straight diagonal line",
  "curved sweeping divider separating a color panel from a light panel",
  "angled color block anchored to the left third of the card",
  "corner-anchored logo badge with a clean open field for contact info",
  "horizontal band split, top third brand color, bottom two-thirds neutral",
  "vertical stripe accent on the right edge, main content on a clean left field",
  "centered medallion layout, logo in a circular badge at top-center",
  "L-shaped color block wrapping the top and left edges",
  "full-bleed color background with a single clean content column",
  "framed border layout, thin accent border around the entire card with content floating inside",
];

export const HIERARCHY_PATTERNS: string[] = [
  "logo dominant at the top, name and contact stacked directly below in descending size",
  "name and title lead top-left, logo mark smaller top-right as a counterbalance",
  "centered symmetrical hierarchy, everything aligned to a vertical center axis",
  "contact block anchored at the bottom, logo and name given the majority of vertical space above",
  "left-aligned hierarchy, every element sharing one strict left margin",
  "logo integrated inline with the company name as a single lockup",
  "diagonal reading flow following the panel split from top-left to bottom-right",
  "grid-based hierarchy, each field given its own equally-weighted cell",
];

export const MARGIN_TREATMENTS: string[] = [
  "a generous 8% safe margin on all sides",
  "a tight, confident 5% margin with elements pushed close to the edge without touching it",
  "asymmetrical margins, wider on the logo side, tighter on the contact side",
  "a uniform 6% margin with a secondary inner grid for alignment",
  "a breathing-room margin of 10% for a premium, uncrowded feel",
];

export const DIVIDER_STYLES: string[] = [
  "no visible divider — color blocking alone separates the zones",
  "a thin 1px accent-color rule separating the major sections",
  "a dotted or dashed accent line as a subtle section break",
  "a soft gradient fade at the boundary between color zones",
  "a bold 4px solid accent bar marking the transition",
  "an icon-marked divider — a small symbol breaking the section",
  "a textured seam — a subtle shadow or bevel marking the zone boundary",
];

export function countCompositions(): number {
  return LAYOUT_ZONES.length * HIERARCHY_PATTERNS.length * MARGIN_TREATMENTS.length * DIVIDER_STYLES.length;
}

/** Deterministic id encoding: "zone-hierarchy-margin-divider" indices. */
export function compositionId(zoneIdx: number, hierIdx: number, marginIdx: number, dividerIdx: number): string {
  return `z${zoneIdx}-h${hierIdx}-m${marginIdx}-d${dividerIdx}`;
}

export function composeFromId(id: string): string {
  const m = id.match(/^z(\d+)-h(\d+)-m(\d+)-d(\d+)$/);
  if (!m) return composeFromIndices(0, 0, 0, 0);
  const [, z, h, mg, d] = m.map(Number) as unknown as number[];
  return composeFromIndices(z, h, mg, d);
}

export function composeFromIndices(zoneIdx: number, hierIdx: number, marginIdx: number, dividerIdx: number): string {
  const zone = LAYOUT_ZONES[zoneIdx % LAYOUT_ZONES.length];
  const hier = HIERARCHY_PATTERNS[hierIdx % HIERARCHY_PATTERNS.length];
  const margin = MARGIN_TREATMENTS[marginIdx % MARGIN_TREATMENTS.length];
  const divider = DIVIDER_STYLES[dividerIdx % DIVIDER_STYLES.length];
  return `Use ${zone}. Arrange the hierarchy so ${hier}. Maintain ${margin}. Mark section boundaries with ${divider}.`;
}

/** Pick a random-but-seedable composition, biased toward a given zone/hierarchy if provided. */
export function randomComposition(seed?: number): { id: string; text: string } {
  const s = seed ?? Math.floor(Math.random() * countCompositions());
  const zLen = LAYOUT_ZONES.length, hLen = HIERARCHY_PATTERNS.length, mLen = MARGIN_TREATMENTS.length, dLen = DIVIDER_STYLES.length;
  const dividerIdx = s % dLen;
  const marginIdx = Math.floor(s / dLen) % mLen;
  const hierIdx = Math.floor(s / (dLen * mLen)) % hLen;
  const zoneIdx = Math.floor(s / (dLen * mLen * hLen)) % zLen;
  const id = compositionId(zoneIdx, hierIdx, marginIdx, dividerIdx);
  return { id, text: composeFromIndices(zoneIdx, hierIdx, marginIdx, dividerIdx) };
}
