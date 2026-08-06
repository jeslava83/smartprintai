import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabase/admin";
import { getSessionUserId } from "../../../lib/supabase/server";
import { uploadDataUrlToStorage } from "../../../lib/storage";
import { normalizeQrTarget, QR_KINDS, QrKind } from "../../../lib/qr/targets";
import { renderQrSvg, renderQrPng } from "../../../lib/qr/render";

interface QrBody {
  kind: QrKind;
  url: string;
  label?: string;
}

// Creates a QR from whatever the customer pasted: normalises it into a real
// destination, renders both a vector and a raster copy, parks them in
// Storage and records the row. No login required — QR creation happens
// before checkout, and checkout itself is guest-friendly.
export async function POST(req: NextRequest) {
  let body: QrBody;
  try {
    body = (await req.json()) as QrBody;
  } catch {
    return NextResponse.json({ error: "Cuerpo inválido" }, { status: 400 });
  }

  if (!QR_KINDS.includes(body.kind)) {
    return NextResponse.json({ error: "Tipo de QR no válido", code: "unknown_kind" }, { status: 400 });
  }

  // Validated server-side as well as in the form: the client check is a
  // convenience, not a guarantee — this route is reachable directly.
  const normalized = normalizeQrTarget(body.kind, body.url);
  if (!normalized.ok || !normalized.url) {
    return NextResponse.json({ error: "Enlace no válido", code: normalized.error }, { status: 400 });
  }

  const userId = await getSessionUserId(); // null for guests, which is fine

  const { data: row, error: insertError } = await supabaseAdmin
    .from("qr_codes")
    .insert({
      user_id: userId,
      kind: body.kind,
      target_url: normalized.url,
      label: body.label ?? null,
    })
    .select()
    .single();

  if (insertError || !row) {
    // Logged in full for us, generic for the customer: raw Postgres text
    // ("Could not find the table 'public.qr_codes'...") means nothing to
    // them and leaks the schema. `code` lets the UI translate it.
    console.error("qr/generate insert error:", insertError?.message);
    return NextResponse.json({ error: "No se pudo guardar el QR", code: "storage_failed" }, { status: 500 });
  }

  try {
    const [svg, png] = await Promise.all([
      renderQrSvg(normalized.url),
      renderQrPng(normalized.url),
    ]);

    const [svgUrl, pngUrl] = await Promise.all([
      uploadDataUrlToStorage(
        `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`,
        `qr/${row.id}`,
        "qr.svg"
      ),
      uploadDataUrlToStorage(
        `data:image/png;base64,${png.toString("base64")}`,
        `qr/${row.id}`,
        "qr.png"
      ),
    ]);

    const { data: updated } = await supabaseAdmin
      .from("qr_codes")
      .update({ svg_url: svgUrl, png_url: pngUrl })
      .eq("id", row.id)
      .select()
      .single();

    return NextResponse.json({ qr: updated ?? { ...row, svg_url: svgUrl, png_url: pngUrl } });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "QR render error";
    console.error("qr/generate render error:", msg);
    // The row survives with null file URLs; the target is still recorded, so
    // the QR can be re-rendered later without the customer redoing anything.
    return NextResponse.json({ error: "No se pudo generar el QR", code: "storage_failed" }, { status: 500 });
  }
}
