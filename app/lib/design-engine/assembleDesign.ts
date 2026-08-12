// ── Turning two raw renders into the finished deliverables ───────────────
// Everything between "OpenAI gave us two images" and "the order has files
// the customer can download". Split out of the route because it now runs
// from the polling endpoint rather than inline with the render, and it must
// behave identically wherever it's called from.

import { supabaseAdmin } from "../supabase/admin";
import { toPrintReadyPng } from "./printSpec";
import { compositeQrOntoBack } from "../qr/render";
import { buildCardPdf, pdfBytesToDataUrl } from "../pdfExport";
import { uploadDataUrlToStorage } from "../storage";

export interface AssembleResult {
  frontImageUrl: string;
  backImageUrl: string;
  pdfUrl: string;
}

/**
 * Normalises both sides to the printer's spec, stamps the real QR on the
 * back when the order has one, builds the PDF, and stores all three.
 *
 * @param qrCodeId when set, the QR is looked up and composited. A failure
 *   there is swallowed on purpose: shipping the card without its QR beats
 *   failing an order that has already been paid for.
 */
export async function assembleAndStoreDesign(
  orderId: string,
  frontBase64: string,
  backBase64: string,
  qrCodeId: string | null,
  accent?: string | null
): Promise<AssembleResult> {
  const [frontPrint, backPrintRaw] = await Promise.all([
    toPrintReadyPng(Buffer.from(frontBase64, "base64")),
    toPrintReadyPng(Buffer.from(backBase64, "base64")),
  ]);

  let backPrint = backPrintRaw;
  if (qrCodeId) {
    const { data: qr } = await supabaseAdmin
      .from("qr_codes")
      .select("target_url")
      .eq("id", qrCodeId)
      .maybeSingle();
    if (qr?.target_url) {
      try {
        backPrint = await compositeQrOntoBack(backPrintRaw, qr.target_url, accent);
      } catch (err) {
        console.error("assemble: QR composite failed:", err instanceof Error ? err.message : err);
      }
    }
  }

  const frontDataUrl = `data:image/png;base64,${frontPrint.toString("base64")}`;
  const backDataUrl = `data:image/png;base64,${backPrint.toString("base64")}`;
  const pdfDataUrl = pdfBytesToDataUrl(await buildCardPdf(frontDataUrl, backDataUrl));

  const [frontImageUrl, backImageUrl, pdfUrl] = await Promise.all([
    uploadDataUrlToStorage(frontDataUrl, orderId, "front.png"),
    uploadDataUrlToStorage(backDataUrl, orderId, "back.png"),
    uploadDataUrlToStorage(pdfDataUrl, orderId, "design.pdf"),
  ]);

  return { frontImageUrl, backImageUrl, pdfUrl };
}
