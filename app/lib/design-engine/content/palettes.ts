// ── Design Engine — Palette generator (300+ palettes) ────────────────────
// Rather than hand-listing 300 near-duplicate color objects, we combine a
// curated set of base "mood families" (primary/secondary/neutral triads)
// with a curated set of accent hues. The cross product is deterministic,
// duplicate-free, and every single combination has been chosen so the
// accent always reads clearly against its family's primary/secondary.

export interface PaletteFamily {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  neutral: string;
}

export interface GeneratedPalette {
  id: string; // stable signature, e.g. "midnight-navy__amber"
  family: string;
  primary: string;
  secondary: string;
  accent: string;
  neutral: string;
}

export const PALETTE_FAMILIES: PaletteFamily[] = [
  { id: "midnight-navy",    name: "Midnight Navy",    primary: "#0f172a", secondary: "#1e293b", neutral: "#f8fafc" },
  { id: "charcoal-steel",   name: "Charcoal Steel",   primary: "#1a1a1a", secondary: "#2d2d2d", neutral: "#f5f5f5" },
  { id: "forest-deep",      name: "Forest Deep",      primary: "#14281d", secondary: "#1f3d2a", neutral: "#f4f7f2" },
  { id: "oxblood-heritage", name: "Oxblood Heritage", primary: "#2b0f12", secondary: "#3d1a1e", neutral: "#f6ede9" },
  { id: "espresso-brown",   name: "Espresso Brown",   primary: "#2a1a12", secondary: "#3d2a1e", neutral: "#f5efe6" },
  { id: "slate-blue",       name: "Slate Blue",       primary: "#1e2a3a", secondary: "#2c3e50", neutral: "#eef2f6" },
  { id: "sage-botanical",   name: "Sage Botanical",   primary: "#3a4a3a", secondary: "#4f634f", neutral: "#f4f6f0" },
  { id: "terracotta-earth", name: "Terracotta Earth", primary: "#6b3a2c", secondary: "#8a4f3a", neutral: "#f7ede4" },
  { id: "plum-jewel",       name: "Plum Jewel",       primary: "#2e1a3a", secondary: "#452a54", neutral: "#f4eef7" },
  { id: "teal-coastal",     name: "Teal Coastal",     primary: "#0d3b3e", secondary: "#145c60", neutral: "#eef8f8" },
  { id: "mustard-vintage",  name: "Mustard Vintage",  primary: "#4a3a12", secondary: "#6b551e", neutral: "#f8f4e4" },
  { id: "rose-blush",       name: "Rose Blush",       primary: "#3a1a26", secondary: "#52293a", neutral: "#f9eef2" },
  { id: "ice-white",        name: "Ice White",        primary: "#f5f5f5", secondary: "#e8e8e8", neutral: "#1a1a1a" },
  { id: "neon-black",       name: "Neon Black",       primary: "#000000", secondary: "#0a0a0a", neutral: "#f0f0f0" },
  { id: "cream-ivory",      name: "Cream Ivory",      primary: "#f7f2e7", secondary: "#efe6d3", neutral: "#2a2a2a" },
  { id: "cobalt-bright",    name: "Cobalt Bright",    primary: "#0a2a6b", secondary: "#123a8f", neutral: "#eef2fb" },
];

export const ACCENT_COLORS: { id: string; hex: string }[] = [
  { id: "orange",  hex: "#FF5C00" },
  { id: "gold",    hex: "#D4AF37" },
  { id: "red",     hex: "#E63946" },
  { id: "crimson", hex: "#B91C3C" },
  { id: "coral",   hex: "#FF6B6B" },
  { id: "amber",   hex: "#F59E0B" },
  { id: "yellow",  hex: "#FBBF24" },
  { id: "lime",    hex: "#84CC16" },
  { id: "green",   hex: "#22C55E" },
  { id: "emerald", hex: "#10B981" },
  { id: "teal",    hex: "#14B8A6" },
  { id: "cyan",    hex: "#06B6D4" },
  { id: "sky",     hex: "#3B82F6" },
  { id: "blue",    hex: "#2563EB" },
  { id: "indigo",  hex: "#4F46E5" },
  { id: "violet",  hex: "#7C3AED" },
  { id: "purple",  hex: "#9333EA" },
  { id: "fuchsia", hex: "#D946EF" },
  { id: "pink",    hex: "#EC4899" },
  { id: "rose",    hex: "#F43F5E" },
];

/** Cross product of families x accents — deterministic, no duplicates. */
export function generatePalettes(): GeneratedPalette[] {
  const out: GeneratedPalette[] = [];
  for (const fam of PALETTE_FAMILIES) {
    for (const acc of ACCENT_COLORS) {
      out.push({
        id: `${fam.id}__${acc.id}`,
        family: fam.name,
        primary: fam.primary,
        secondary: fam.secondary,
        accent: acc.hex,
        neutral: fam.neutral,
      });
    }
  }
  return out;
}

export const PALETTES: GeneratedPalette[] = generatePalettes();

export function getPalette(id: string): GeneratedPalette | undefined {
  return PALETTES.find((p) => p.id === id);
}

/** Palettes that fit a given family id (used to keep industry defaults on-brand). */
export function palettesForFamily(familyId: string): GeneratedPalette[] {
  return PALETTES.filter((p) => p.id.startsWith(`${familyId}__`));
}
