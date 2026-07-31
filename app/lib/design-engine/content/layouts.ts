// ── Design Engine — Layout generator (100 named layouts) ─────────────────
// 5 logo positions x 4 contact-block positions x 5 panel ratios = 100
// distinct, named layout variants, composed on demand.

export const LOGO_POSITIONS: string[] = [
  "top-left corner",
  "top-center, medallion style",
  "top-right corner, counterbalanced by left-aligned text",
  "corner badge overlapping the panel seam",
  "inline with the company name as a single lockup",
];

export const CONTACT_POSITIONS: string[] = [
  "bottom-left, stacked vertically",
  "bottom-center, horizontally distributed",
  "bottom-right, right-aligned",
  "right-hand column, vertically centered",
];

export const PANEL_RATIOS: string[] = [
  "30/70 split",
  "35/65 split",
  "40/60 split",
  "50/50 split",
  "full-bleed single field, no hard split",
];

export interface NamedLayout {
  id: string;
  name: string;
  instruction: string;
}

export function generateLayouts(): NamedLayout[] {
  const out: NamedLayout[] = [];
  LOGO_POSITIONS.forEach((logo, li) => {
    CONTACT_POSITIONS.forEach((contact, ci) => {
      PANEL_RATIOS.forEach((ratio, ri) => {
        const id = `l${li}-c${ci}-r${ri}`;
        out.push({
          id,
          name: `Layout ${id.toUpperCase()}`,
          instruction: `Logo positioned at the ${logo}. Contact block positioned at the ${contact}. Panel proportion follows a ${ratio}.`,
        });
      });
    });
  });
  return out;
}

export const LAYOUTS: NamedLayout[] = generateLayouts();

export function getLayout(id: string): NamedLayout | undefined {
  return LAYOUTS.find((l) => l.id === id);
}
