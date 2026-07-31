// ── Design Engine — Art Direction taxonomy (50+ styles) ─────────────────
// Organized into families so related styles share a visual DNA but differ
// enough to give real variety. Each entry has a short descriptive note used
// directly in the master prompt (stage 7).

export interface ArtDirectionEntry {
  id: string;
  family: string;
  label: string;
  note: string;
}

export const ART_DIRECTIONS: ArtDirectionEntry[] = [
  // ── Corporate ──────────────────────────────────────────────────────────
  { id: "corporate", family: "Corporate", label: "Corporate", note: "confident, structured, institutional trust — a crisp grid, a restrained color story, unimpeachable professionalism in every line" },
  { id: "corporate-minimal", family: "Corporate", label: "Corporate Minimal", note: "stripped-down corporate confidence — a single accent color, enormous white space, nothing decorative" },
  { id: "corporate-bold", family: "Corporate", label: "Corporate Bold", note: "corporate structure with one loud, saturated accent block that anchors the whole composition" },
  { id: "institutional", family: "Corporate", label: "Institutional", note: "government-agency, bank-grade formality — symmetrical, conservative, zero risk-taking" },
  { id: "executive", family: "Corporate", label: "Executive", note: "understated power — deep navy or charcoal grounded by a gold or silver accent, a serif logotype, boardroom-ready restraint" },

  // ── Luxury ─────────────────────────────────────────────────────────────
  { id: "luxury", family: "Luxury", label: "Luxury", note: "restrained opulence — generous negative space, a single metallic or jewel-tone accent used sparingly, refined serif or thin sans typography" },
  { id: "boutique-luxury", family: "Luxury", label: "Boutique Luxury", note: "small-atelier exclusivity — hand-finished textures, a monogram-style mark, intimate scale rather than grandeur" },
  { id: "heritage-luxury", family: "Luxury", label: "Heritage Luxury", note: "old-money permanence — engraved-looking linework, a crest-like mark, deep forest or oxblood tones" },
  { id: "modern-luxury", family: "Luxury", label: "Modern Luxury", note: "luxury reinterpreted with clean geometry — glossy black, a single gold line, contemporary confidence" },
  { id: "opulent", family: "Luxury", label: "Opulent", note: "maximal richness within discipline — deep jewel tones, metallic foil effect, ornamental but never cluttered" },

  // ── Minimal ────────────────────────────────────────────────────────────
  { id: "minimal", family: "Minimal", label: "Minimal", note: "radical simplicity — one clear focal element, enormous white space, typography alone carries the entire hierarchy" },
  { id: "scandinavian-minimal", family: "Minimal", label: "Scandinavian Minimal", note: "soft neutral palette, generous air, a single organic accent shape, calm and unhurried" },
  { id: "swiss-minimal", family: "Minimal", label: "Swiss Minimal", note: "strict grid, one bold sans-serif, primary red/black/white accent, International Typographic Style discipline" },
  { id: "monochrome-minimal", family: "Minimal", label: "Monochrome Minimal", note: "a single hue at varying tints and shades, contrast carried entirely by value, no competing colors" },

  // ── Industrial ─────────────────────────────────────────────────────────
  { id: "industrial", family: "Industrial", label: "Industrial", note: "rugged, mechanical, built-for-work — bold condensed type, subtle metal or concrete texture, high-contrast dark palette" },
  { id: "rugged-industrial", family: "Industrial", label: "Rugged Industrial", note: "worksite-tough — distressed edges, heavy-duty iconography, safety-orange or steel-gray accents" },
  { id: "urban-industrial", family: "Industrial", label: "Urban Industrial", note: "warehouse-loft aesthetic — exposed-brick texture cues, matte black, a single warm accent" },
  { id: "blueprint-industrial", family: "Industrial", label: "Blueprint Industrial", note: "technical-drawing motif — thin cyan or white linework on a dark ground, engineering-schematic feel" },

  // ── Modern ─────────────────────────────────────────────────────────────
  { id: "modern", family: "Modern", label: "Modern", note: "clean geometric shapes, bold intentional color blocking, a contemporary sans-serif system, energetic but controlled" },
  { id: "geometric-modern", family: "Modern", label: "Geometric Modern", note: "hard-edged geometric shapes as the primary decorative device, flat color, no gradients" },
  { id: "bold-modern", family: "Modern", label: "Bold Modern", note: "oversized type, high color contrast, confident asymmetry" },
  { id: "modern-editorial", family: "Modern", label: "Modern Editorial", note: "magazine-layout sensibility — a strong type hierarchy, generous margins, one striking accent rule" },

  // ── Creative ───────────────────────────────────────────────────────────
  { id: "creative", family: "Creative", label: "Creative", note: "expressive and memorable — an unexpected but harmonious color pairing, playful iconography, still fully legible" },
  { id: "playful", family: "Creative", label: "Playful", note: "rounded shapes, bright friendly palette, a light-hearted mascot-free energy" },
  { id: "artisan", family: "Creative", label: "Artisan", note: "handmade warmth — organic linework, a hand-lettered feel in the logotype, craft-market authenticity" },
  { id: "handcrafted", family: "Creative", label: "Handcrafted", note: "textured paper feel, imperfect hand-drawn icon accents, warm earthy palette" },
  { id: "whimsical", family: "Creative", label: "Whimsical", note: "light, airy, a touch of surprise in the composition, pastel-leaning palette" },

  // ── High Tech ──────────────────────────────────────────────────────────
  { id: "high-tech", family: "High Tech", label: "High Tech", note: "dark UI-inspired palette, thin glowing accent lines, subtle circuit or grid motifs, futuristic geometric sans-serif" },
  { id: "cyber", family: "High Tech", label: "Cyber", note: "near-black background, neon cyan/magenta accent, sharp angular dividers, digital-native energy" },
  { id: "futuristic", family: "High Tech", label: "Futuristic", note: "gradient-lit dark surfaces, thin glowing edges, a sense of forward motion" },
  { id: "tech-startup", family: "High Tech", label: "Tech Startup", note: "friendly SaaS-brand energy — a single vibrant accent on white or near-white, rounded geometric icon" },

  // ── Organic / Natural ──────────────────────────────────────────────────
  { id: "organic", family: "Organic", label: "Organic", note: "flowing natural shapes, earthy greens and browns, a hand-in-nature feel" },
  { id: "botanical", family: "Organic", label: "Botanical", note: "leaf-line motifs, soft sage and cream palette, delicate linework" },
  { id: "earthy", family: "Organic", label: "Earthy", note: "clay, terracotta, and moss tones, matte natural texture, grounded and calm" },
  { id: "rustic-natural", family: "Organic", label: "Rustic Natural", note: "reclaimed-wood texture cues, warm amber palette, hand-tooled iconography" },

  // ── Vintage / Retro ────────────────────────────────────────────────────
  { id: "vintage", family: "Vintage", label: "Vintage", note: "aged-paper warmth, a classic serif or slab logotype, muted heritage palette" },
  { id: "retro-diner", family: "Vintage", label: "Retro Diner", note: "50s Americana energy — chrome accents, cherry red and cream, playful bold script" },
  { id: "mid-century", family: "Vintage", label: "Mid-Century", note: "1960s design language — mustard, teal, and burnt orange, geometric abstraction" },
  { id: "classic-americana", family: "Vintage", label: "Classic Americana", note: "badge-style crest, navy and cream, trustworthy small-town heritage" },

  // ── Coastal / Fresh ────────────────────────────────────────────────────
  { id: "coastal", family: "Coastal", label: "Coastal", note: "sea-glass blues and sandy neutrals, breezy open composition, salt-air freshness" },
  { id: "fresh-clean", family: "Coastal", label: "Fresh & Clean", note: "crisp whites, a single fresh accent color, plenty of breathing room" },
  { id: "spa-wellness", family: "Coastal", label: "Spa & Wellness", note: "soft sage and cream, gentle rounded forms, a calm unhurried atmosphere" },

  // ── Medical / Clean ────────────────────────────────────────────────────
  { id: "clinical-clean", family: "Medical", label: "Clinical Clean", note: "sterile white and cool blue, precise alignment, absolute clarity and trust" },
  { id: "medical-trust", family: "Medical", label: "Medical Trust", note: "reassuring teal and white, a soft rounded cross or plus motif, approachable authority" },

  // ── Bold / Vibrant ─────────────────────────────────────────────────────
  { id: "vibrant", family: "Vibrant", label: "Vibrant", note: "saturated multi-color energy, confident and loud, still organized by a clear grid" },
  { id: "neon-bold", family: "Vibrant", label: "Neon Bold", note: "electric neon accents on a near-black ground, high-energy nightlife feel" },
  { id: "pop-color", family: "Vibrant", label: "Pop Color", note: "flat saturated color blocks in an unexpected pairing, graphic and punchy" },

  // ── Editorial ──────────────────────────────────────────────────────────
  { id: "editorial", family: "Editorial", label: "Editorial", note: "type-led magazine sensibility, a strong headline hierarchy, restrained accent color" },
  { id: "magazine-style", family: "Editorial", label: "Magazine Style", note: "column-inspired structure, a pull-quote-like CTA treatment, sophisticated black/white/one-accent palette" },

  // ── Authority / Security ───────────────────────────────────────────────
  { id: "authoritative", family: "Authority", label: "Authoritative", note: "deep navy or black, sharp angular dividers, a badge or shield motif, zero softness" },
  { id: "security-bold", family: "Authority", label: "Security Bold", note: "high-contrast dark palette with a single alert accent, unmistakably serious" },

  // ── Family / Community ─────────────────────────────────────────────────
  { id: "friendly-family", family: "Community", label: "Friendly & Family", note: "warm rounded shapes, approachable color palette, inviting and trustworthy for households" },
  { id: "community-warm", family: "Community", label: "Community Warm", note: "hand-in-hand warmth, soft earthy accent, neighborhood-scale trust" },

  // ── Gourmet / Culinary ─────────────────────────────────────────────────
  { id: "gourmet", family: "Culinary", label: "Gourmet", note: "rich dark ground with a single appetizing accent color, elegant serif logotype, fine-dining restraint" },
  { id: "culinary-elegant", family: "Culinary", label: "Culinary Elegant", note: "charcoal and gold, a plated-dish sense of composition, upscale restaurant polish" },
  { id: "farm-to-table", family: "Culinary", label: "Farm to Table", note: "kraft-paper texture cue, sage and terracotta, hand-stamped rustic charm" },
];

export const ALL_ART_DIRECTION_IDS: string[] = ART_DIRECTIONS.map((a) => a.id);

export function getArtDirection(id: string): ArtDirectionEntry | undefined {
  return ART_DIRECTIONS.find((a) => a.id === id);
}
