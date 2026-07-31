# SmartPrint AI — Design Engine

Implements the 12-stage pipeline you specced, as a self-contained module that
sits *next to* your existing `app/api/generate-card/route.ts` rather than
replacing it — nothing about your current flow breaks if this isn't wired up.

## Stage → file map

| Stage | What it does | File |
|---|---|---|
| 0 | Input shape | `app/lib/design-engine/types.ts` (`DesignInput`) |
| 1–2 | Brand personality + style selection (one LLM call) | `app/lib/design-engine/analysis.ts` |
| 3–4 | Universal rules + canonical layout order (static) | `app/lib/design-engine/rulesAndLayout.ts` |
| 5 | Art direction pick, biased by learned weights | `app/lib/design-engine/artDirection.ts` |
| 6 | Internal creative brief (no image call yet) | `app/lib/design-engine/creativeBrief.ts` |
| 7 | >1000-word master prompt | `app/lib/design-engine/masterPrompt.ts` |
| 8 | Call `gpt-image-2` | `app/lib/design-engine/generateAndEvaluate.ts` |
| 9 | Vision model grades the result 0–100 per category | `app/lib/design-engine/generateAndEvaluate.ts` |
| 10–11 | Run + persist (see "1 attempt" note below) | `app/lib/design-engine/orchestrator.ts` |
| 12 | Update learned weights on user selection/regeneration | `app/lib/design-engine/learning.ts` |
| — | Supabase/Postgres persistence for 11 & 12 | `app/lib/design-engine/knowledgeBase.ts` |
| — | HTTP endpoints | `app/api/design-engine/generate/route.ts`, `app/api/design-engine/feedback/route.ts` |

## Setup

**1. Install the Supabase client**
```bash
npm install @supabase/supabase-js
```

**2. Create a Supabase project** (or use an existing Postgres instance) and run
`sql/schema.sql` once in the Supabase SQL editor. It creates two tables:
`generation_records` (stage 11 raw log) and `industry_profiles` (stage 12
learned weights), with Row Level Security turned on — only your server-side
service-role key can read/write them, which is what these routes use.

**3. Add to `.env.local`:**
```
OPENAI_API_KEY=sk-...          # you already have this
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # service_role key, NOT the anon key
# optional — see "model names" caveat below
OPENAI_TEXT_MODEL=gpt-4o-mini
OPENAI_VISION_MODEL=gpt-4o
```

**4. Copy the folders** `app/lib/design-engine/` and
`app/api/design-engine/` into your project at the matching paths, merging
into your existing `app/` folder (don't overwrite `app/api/generate-card/`,
this is additive).

## Calling it from the frontend

```ts
// Generate a design
const res = await fetch("/api/design-engine/generate", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    name: info.name, company: info.company, industry: info.industry,
    services: info.services, colors: info.specialInstructions,
    socials: info.socials, preferredStyle: undefined, // or "Luxury" etc.
    side: "front", phone: info.phone, email: info.email, website: info.website,
  }),
});
const { generationId, imageUrl, score, belowThreshold } = await res.json();

// When the user picks this design (your "Seleccionar este diseño" button):
await fetch("/api/design-engine/feedback", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ generationId, choice: "selected" }),
});

// When the user hits "Regenerar" BEFORE calling generate again:
await fetch("/api/design-engine/feedback", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ generationId, choice: "regenerated" }),
});
```

This isn't wired into `smartprint-v4_2.tsx` yet — swapping
`generateDalleImage()` to call this endpoint instead of `/api/generate-card`,
and hooking the feedback calls into your existing "Seleccionar"/"Regenerar"
buttons, is the next step whenever you're ready for it.

## Deliberate scope decisions (per your answers)

- **1 attempt, no auto-regeneration loop.** Stage 9 still grades every
  generation and stores `belowThreshold` on the record, but the engine will
  not silently retry to hit 90 — that was your call, to avoid 3x cost/latency
  per generation. Your existing "Regenerar" button *is* stage 10, done
  manually, and every click now also feeds stage 12 as a negative signal.
  If you change your mind later, `MAX_ATTEMPTS` in `orchestrator.ts` is a
  single constant to bump.
- **Real Postgres/Supabase**, not local JSON files, so this works the same
  in local dev and once you deploy.

## Honest limitations to know about

- **"Learning" is a weighted-count heuristic, not a trained ML model.**
  Stage 12 tracks how many times each palette/typography/composition/style
  "signature" was selected vs. regenerated per industry, and stage 5/2 bias
  toward whatever has the highest net score. That's a legitimate, simple
  form of continuous improvement — just not a neural net, so don't expect
  it to generalize beyond "this worked before for this industry."
- **Logo upload isn't used yet.** `DesignInput.logoUrl` is accepted but not
  fed into generation as a reference image. To actually incorporate an
  uploaded logo you'd switch stage 8 to the `images.edit` endpoint with the
  logo as an input image — a reasonable next increment, not built here.
- **QR codes**: image models can't reliably draw a QR code that actually
  scans — they draw QR-*looking* noise. If you want "QR" in the stage-4
  layout to be real, generate it with a proper QR library (e.g. the `qrcode`
  npm package) and composite it in the frontend/print step, not via prompt.
- **Model names may drift.** `OPENAI_TEXT_MODEL` / `OPENAI_VISION_MODEL`
  default to `gpt-4o-mini` / `gpt-4o` in `openaiClient.ts` — verify current
  availability and pricing at the OpenAI models docs before relying on this
  in production; these are safe, long-available defaults but not necessarily
  the cheapest or best option by the time you read this.
- **Cost per generation**: roughly 1 text/JSON call (stages 1–2) + 1
  `gpt-image-2` call at `quality: "high"` (~$0.21) + 1 vision grading call
  (stage 9) — three API calls total per single-attempt generation.

## Content library expansion (v2)

Adds a much larger, combinatorially-generated content base under
`app/lib/design-engine/content/`, so the engine draws from real variety
instead of a handful of hardcoded options. Verified counts (run
`npx ts-node` against any file in `content/` to reproduce):

| Requested | Delivered | How |
|---|---|---|
| 150+ industries | **189** | hand-curated catalog, `content/industries.ts` |
| 50+ styles | **56** | named art-direction catalog, `content/artDirections.ts` |
| 500+ CTAs | **520** | 20 base actions × 13 suffixes × 2 languages, `content/ctas.ts` |
| 2,000+ composition rules | **2,800** | 10 zones × 8 hierarchies × 5 margins × 7 dividers, `content/compositions.ts` |
| 300+ color palettes | **320** | 16 mood families × 20 accents, `content/palettes.ts` |
| 1,000+ hero images | **1,134 documented refs** | 189 industries × 6 shot types — see note below |
| 100+ layouts | **100** | 5 logo positions × 4 contact positions × 5 panel ratios, `content/layouts.ts` |

**Important honesty note on "hero images":** per your call, these are a
**documented reference catalog**, not 1,134 actual generated images.
Each entry is a structured text description (e.g. "close-up macro shot of
the primary tool symbolic of Roofing...") meant to (a) feed a stronger,
more specific iconography hint into the master prompt, and (b) serve as a
ready-made brief if you ever want to commission or curate real stock
photos later. Generating real images at this scale would cost real money
per image and wasn't part of what you asked for. Swapping in real images
later doesn't require restructuring anything — `content/heroImages.ts`
already has the exact slot (`description`) where a real image URL could
go instead.

**Why combinatorial generation instead of a static list:** 500 individually
hand-written CTAs or 2,000 hand-written composition rules would mostly be
near-duplicates of each other — low real value for a lot of dead weight in
the codebase. Instead, each of these is a small, high-quality vocabulary
(the actual content you'd review and edit) combined by a deterministic
function. You get the requested scale of *distinct, non-duplicate* outputs
while only maintaining a fraction of the raw text, and it plugs directly
into the existing stage-12 learning system (which already tracks arbitrary
string "signatures" — it now tracks palette, typography, composition,
style, **cta**, and **layout** signatures per industry).

### What changed under the hood
- `types.ts` — `ArtDirection` widened from an 8-value union to any of the
  56 catalog ids; `IndustryProfile.weights` and `GenerationRecord` gained
  `cta` and `layout` signature tracking.
- `industryPriors.ts` — now looks up the 189-industry catalog instead of a
  16-entry hardcoded map.
- `artDirection.ts` — chooses from all 56 styles, biased by learned weights.
- `analysis.ts` — its fallback path (used only if the OpenAI text call
  fails) now draws from the real 320-palette pool and 2,800-combo
  composition engine instead of two hardcoded values.
- `creativeBrief.ts` — now also picks a CTA phrase (language-aware, from
  the 520-item pool) and a layout (from the 100-item pool), both biased by
  learned weights, plus a documented hero-image reference for extra
  iconography flavor.
- `masterPrompt.ts` — the CTA line in the prompt is now the actual chosen
  phrase (not a generic placeholder), and a specific layout instruction is
  added alongside the composition instruction.

### Migration required
Your Supabase database already has live data from before this upgrade.
Run `sql/migration_002_cta_layout.sql` in the Supabase SQL Editor (adds
two new columns to `generation_records`; does not touch existing rows).
The `industry_profiles.weights` JSON column needs no migration — the code
now backfills missing `cta`/`layout` keys automatically when it reads an
older row.

### Verified, not just claimed
Every count in the table above was verified by actually running the
generator functions (via `ts-node`), not estimated by reading the code.
The full engine (all files in `content/` plus every file that imports
them, including both API routes) was also type-checked end to end with
the real TypeScript compiler — zero errors.

## AI design credits, auth & Stripe (added)

Gates `POST /api/design-engine/generate` behind a credit system instead of
letting anyone call it unlimited times: 1 free design with no account, then
signup + purchased "Diseños AI" credits (5/20/50 packages via Stripe).

### Setup

1. **Run the migration** — `sql/migration_003_credits_system.sql` in the
   Supabase SQL Editor (after `schema.sql` and `migration_002...`). Creates
   `design_credits`, `generation_attempts`, `credit_purchases`,
   `api_cost_log`, the `user_cost_summary` view, and the
   `consume_design_credit` / `refund_design_credit` / `add_paid_designs`
   RPCs. Requires Supabase Auth enabled (default on any project).
2. **Fill in `.env.local`** — see the comments added next to each new key:
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Supabase dashboard → Settings → API),
   `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` (Stripe dashboard, test
   mode to start), and optionally `STRIPE_PRICE_5/20/50` if you've created
   real Products/Prices — checkout falls back to an inline price from
   `app/lib/credits/pricing.ts` if those are blank. `ADMIN_API_KEY` was
   auto-generated for you.
3. **Add the webhook endpoint** in Stripe: `https://<your-domain>/api/stripe/webhook`,
   listening for `checkout.session.completed`.

### How it works

- **Credit accounting**: `design_credits` per user (`free_designs_remaining`,
  `paid_designs_remaining`, `total_designs_generated`). Anonymous visitors
  get one free design tracked by browser fingerprint + IP in
  `generation_attempts` (no account needed) — `app/lib/credits/guard.ts` is
  the single gate all of this goes through before OpenAI is ever called.
- **1 credit = 1 design (front+back)**, not 1 credit per image — see the
  `designId` comment at the top of `guard.ts`.
- **Never calls OpenAI without a credit**: `guardAndConsume` returns a 402
  before `runDesignPipeline` is reached; the frontend opens the signup or
  purchase modal instead of retrying.
- **"Personalizar" panel** (palette/font swap) reactivates the existing
  `Card`/`DEFAULT_DESIGNS` components — pure client-side CSS, never touches
  OpenAI, doesn't spend a credit.
- **Cost tracking**: every OpenAI call logs a row to `api_cost_log` via
  `app/lib/credits/costContext.ts` (an `AsyncLocalStorage` so
  `openaiClient.ts` doesn't need the user/session threaded through every
  function). The admin dashboard's "Costos & Ingresos" panel reads the
  `user_cost_summary` view through `/api/admin/costs` (protected by
  `ADMIN_API_KEY`, separate from the existing demo admin login).
- **Rate limiting**: 3 attempts/10min per fingerprint, 8/hour per IP,
  30/day per account — plain Postgres count queries against
  `generation_attempts`, no extra infra. Tune in `guard.ts`.

### Known limitation

Anonymous free-design abuse prevention (fingerprint + IP) can be defeated
by clearing cookies/using a different browser or VPN — this is a
reasonable-effort deterrent, not a hard guarantee, which is standard for
this kind of gate.

## Arquitectura de 3 conceptos (propose → elegir → finalize)

Reemplaza el flujo anterior (generar frente, luego reverso, por separado) por
el descrito en `SmartPrint_AI_OpenAI_Claude_Architecture.pdf`:

1. **`POST /api/design-engine/propose`** — una sola llamada a la Responses
   API de OpenAI (`app/lib/design-engine/openaiClient.ts:generateConceptsCall`)
   con el tool `image_generation` + Structured Outputs (`text.format`
   json_schema). Devuelve una imagen comparativa con los 3 conceptos (frente
   y reverso cada uno) y el JSON de cada concepto (paleta, tipografías,
   layout). Consume 1 crédito — mismo `guardAndConsume` que ya protegía la
   ruta anterior.
2. El usuario elige un concepto en el cliente (sin llamada a red).
3. **`POST /api/design-engine/finalize`** — genera el frente y el reverso
   finales (alta calidad) usando exactamente la paleta/tipografía/layout del
   concepto elegido (`app/lib/design-engine/finalPrompt.ts`), y arma el PDF
   de impresión (`app/lib/pdfExport.ts`). No cobra un crédito adicional —
   depende del mismo `designId` que ya pagó `/propose` — pero solo puede
   ejecutarse una vez por `designId` (`isDesignAlreadyFinalized`) para que no
   se pueda abusar generando renders finales gratis en loop.

### Nota honesta sobre "2400×1200 px, 300 DPI, con sangrado"

El PDF pide ese tamaño exacto, pero ningún modelo de imagen de OpenAI lo
genera nativamente, y no existe forma mecánica de agregar sangrado real a una
imagen que nunca se generó con esos píxeles de más. Lo que se implementó:
tamaño de tarjeta real (3.5×2in) a ~512 DPI (por encima del mínimo de 300),
y el prompt final (`finalPrompt.ts`) le pide al modelo diseño "full bleed"
(fondo hasta los bordes) para que el recorte no deje márgenes blancos. Si
necesitas sangrado mecánico real para una imprenta específica, eso requiere
una pasada de edición de imagen (ej. `sharp`) que no está implementada.

### Nuevo env var opcional

`OPENAI_CONCEPT_MODEL` (default `gpt-4.1`) — el modelo usado para la llamada
combinada de `/propose`. Verifica que tu cuenta de OpenAI tenga acceso al
tool `image_generation` en la Responses API antes de lanzar a producción.

### Si ya corriste `migration_003_credits_system.sql` antes de este cambio

El check constraint de `api_cost_log.stage` necesita el valor nuevo
`'concept'`:
```sql
alter table api_cost_log drop constraint api_cost_log_stage_check;
alter table api_cost_log add constraint api_cost_log_stage_check
  check (stage in ('analysis','image','vision','concept'));
```
