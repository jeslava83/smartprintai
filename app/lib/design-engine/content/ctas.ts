// ── Design Engine — CTA phrase generator (500+ phrases) ──────────────────
// 20 base call-to-action phrases x 13 suffix modifiers x 2 languages
// (bilingual, index-aligned) = 520 unique, non-duplicate CTA strings,
// generated deterministically rather than hand-typed one by one.

interface Bilingual { es: string; en: string }

export const CTA_BASE_ACTIONS: Bilingual[] = [
  { es: "Llama Ahora",              en: "Call Now" },
  { es: "Reserva Hoy",              en: "Book Today" },
  { es: "Cotización Gratis",        en: "Get a Free Quote" },
  { es: "Agenda tu Visita",         en: "Schedule Your Visit" },
  { es: "Visítanos Hoy",            en: "Visit Us Today" },
  { es: "Ordena Ahora",             en: "Order Now" },
  { es: "Reserva tu Lugar",         en: "Reserve Your Spot" },
  { es: "Comienza Ahora",           en: "Get Started" },
  { es: "Contáctanos Hoy",          en: "Contact Us Today" },
  { es: "Solicita una Consulta",    en: "Request a Consultation" },
  { es: "Compra Ahora",             en: "Shop Now" },
  { es: "Conoce Más",               en: "Learn More" },
  { es: "Reclama tu Descuento",     en: "Claim Your Discount" },
  { es: "Mira Nuestro Trabajo",     en: "See Our Work" },
  { es: "Únete Hoy",                en: "Join Us Today" },
  { es: "Pide tu Cita",             en: "Request an Appointment" },
  { es: "Escríbenos",               en: "Message Us" },
  { es: "Descubre Más",             en: "Discover More" },
  { es: "Programa tu Servicio",     en: "Schedule Service" },
  { es: "Pregunta Hoy",             en: "Ask Today" },
];

export const CTA_SUFFIXES: Bilingual[] = [
  { es: "",                              en: "" },
  { es: " — Cupos Limitados",            en: " — Limited Spots" },
  { es: " — Cotización Gratis",          en: " — Free Quote" },
  { es: " — Servicio el Mismo Día",      en: " — Same-Day Service" },
  { es: " — Financiamiento Disponible",  en: " — Financing Available" },
  { es: " — Garantizado",                en: " — Guaranteed" },
  { es: " — Sin Compromiso",             en: " — No Obligation" },
  { es: " — Precios Justos",             en: " — Fair Pricing" },
  { es: " — Disponible 24/7",            en: " — Available 24/7" },
  { es: " — Estimado Gratis",            en: " — Free Estimate" },
  { es: " — Licenciado y Asegurado",     en: " — Licensed & Insured" },
  { es: " — Atención Inmediata",         en: " — Immediate Attention" },
  { es: " — Habla Español",              en: " — Se Habla Español" },
];

export interface GeneratedCTA {
  id: string;      // stable signature, e.g. "call-now__free-quote__es"
  lang: "es" | "en";
  text: string;
}

export function generateCTAs(): GeneratedCTA[] {
  const out: GeneratedCTA[] = [];
  CTA_BASE_ACTIONS.forEach((action, ai) => {
    CTA_SUFFIXES.forEach((suffix, si) => {
      (["es", "en"] as const).forEach((lang) => {
        out.push({
          id: `action${ai}__suffix${si}__${lang}`,
          lang,
          text: `${action[lang]}${suffix[lang]}`,
        });
      });
    });
  });
  return out;
}

export const CTAS: GeneratedCTA[] = generateCTAs();

export function ctasForLang(lang: "es" | "en"): GeneratedCTA[] {
  return CTAS.filter((c) => c.lang === lang);
}

export function getCTA(id: string): GeneratedCTA | undefined {
  return CTAS.find((c) => c.id === id);
}
