import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { guardAndConsume, refundCredit, logAttempt, CreditType } from "../../../lib/credits/guard";
import { runWithCostContext } from "../../../lib/credits/costContext";
import { CallerIdentity } from "../../../lib/credits/identity";
import { generateConceptsCall } from "../../../lib/design-engine/openaiClient";
import {
  CONCEPT_SYSTEM_PROMPT,
  buildConceptUserPrompt,
  CONCEPTS_JSON_SCHEMA,
} from "../../../lib/design-engine/conceptPrompt";
import { uploadDataUrlToStorage } from "../../../lib/storage";
import { normalizeContactInput } from "../../../lib/design-engine/normalizeContact";
import type { ConceptInput } from "../../../lib/design-engine/conceptTypes";

type ProposeBody = ConceptInput & { fingerprint?: string; designId?: string; hasQr?: boolean };

// "Una sola llamada": this is the only route that talks to OpenAI's image
// model for the exploration phase — one Responses API call returns the
// 3-concept comparison image AND the structured JSON for each concept.
// Credit-gated exactly like the old /generate route (see guard.ts) so
// OpenAI is never reached without a valid free/paid credit.
export async function POST(req: NextRequest) {
  let identity: CallerIdentity | null = null;
  let creditType: CreditType | "already_charged" | null = null;
  let designId = "";
  let input: ProposeBody | null = null;

  try {
    input = (await req.json()) as ProposeBody;
    if (!input.company || !input.industry) {
      return NextResponse.json({ error: "company and industry are required" }, { status: 400 });
    }

    designId = input.designId || randomUUID();

    const guard = await guardAndConsume(req, input.fingerprint, {
      designId,
      industry: input.industry,
      side: "concept",
    });

    if (guard.blocked) {
      return NextResponse.json(
        {
          error:
            guard.reason === "no_credit"
              ? "No design credits remaining"
              : "Too many attempts — please wait a bit and try again",
          code: guard.reason,
        },
        { status: guard.status }
      );
    }

    identity = guard.identity;
    creditType = guard.creditType;
    // Tidied before the model ever sees it — a name typed in lowercase or a
    // phone typed as ten run-together digits would otherwise be printed
    // exactly that way, since the prompt copies contact data verbatim.
    const currentInput = normalizeContactInput(input);

    const { imageBase64, concepts } = await runWithCostContext(
      { designId, userId: identity.userId },
      () =>
        generateConceptsCall(
          CONCEPT_SYSTEM_PROMPT,
          buildConceptUserPrompt(currentInput, !!currentInput.hasQr),
          CONCEPTS_JSON_SCHEMA,
          "high"
        )
    );

    await logAttempt(identity, "success", creditType, {
      designId,
      industry: input.industry,
      side: "concept",
    });

    const dataUrl = `data:image/png;base64,${imageBase64}`;

    // Park the approved-preview image in Storage so the post-payment render
    // can be handed the exact artwork the customer chose. Returned as a
    // small URL the client can carry through checkout — a multi-MB data URL
    // would blow up the order payload. Non-fatal: if the upload fails the
    // preview still works, the final render just falls back to the text
    // description of the concept.
    let comparisonImageRef: string | null = null;
    try {
      comparisonImageRef = await uploadDataUrlToStorage(dataUrl, `concepts/${designId}`, "comparison.png");
    } catch (err) {
      console.error("propose: comparison image upload failed:", err instanceof Error ? err.message : err);
    }

    return NextResponse.json({
      designId,
      comparisonImageUrl: dataUrl,
      comparisonImageRef,
      concepts,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Server error";
    console.error("design-engine/propose error:", msg);

    if (
      identity?.userId &&
      creditType &&
      creditType !== "already_charged" &&
      creditType !== "free_anon"
    ) {
      await refundCredit(identity.userId, creditType);
    }
    if (identity) {
      await logAttempt(identity, "error", creditType ?? "none", {
        designId,
        industry: input?.industry,
        side: "concept",
        errorMessage: msg,
      });
    }

    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
