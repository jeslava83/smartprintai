// ── US address autocomplete (Mapbox) ────────────────────────────────────
// Replaced Radar (see git history / app/lib/radar.ts) after Radar dropped
// self-serve signup in favor of a sales-only flow. Mapbox's Geocoding API
// still has a genuine self-serve free tier and a public access token
// that's meant for direct client-side use (same model as a Google Maps
// browser key). No-ops (empty suggestions) if
// NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN isn't set, same graceful-degradation
// pattern as isStripeConfigured.

export interface AddressSuggestion {
  formattedAddress: string;
  addressLabel: string;
  city: string;
  stateCode: string;
  postalCode: string;
}

interface MapboxContextEntry {
  id: string;
  text: string;
  short_code?: string;
}

interface MapboxFeature {
  place_name: string;
  text: string;
  address?: string;
  context?: MapboxContextEntry[];
}

export const isAddressAutocompleteConfigured = !!process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;

export async function addressAutocomplete(query: string): Promise<AddressSuggestion[]> {
  if (!isAddressAutocompleteConfigured || query.trim().length < 4) return [];
  try {
    const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN as string;
    const res = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?autocomplete=true&country=us&types=address&limit=5&access_token=${token}`
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { features?: MapboxFeature[] };
    return (data.features || []).map((f) => {
      const ctx = f.context || [];
      const city = ctx.find((c) => c.id.startsWith("place."))?.text || "";
      const region = ctx.find((c) => c.id.startsWith("region."));
      const stateCode = region?.short_code?.replace(/^US-/, "") || "";
      const postalCode = ctx.find((c) => c.id.startsWith("postcode."))?.text || "";
      return {
        formattedAddress: f.place_name,
        addressLabel: [f.address, f.text].filter(Boolean).join(" ") || f.place_name,
        city,
        stateCode,
        postalCode,
      };
    });
  } catch {
    return [];
  }
}
