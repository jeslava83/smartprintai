import { NextRequest, NextResponse } from "next/server";
import {
  isDesignAlreadyCharged,
  isDesignAlreadyFinalized,
  logAttempt,
} from "../../../lib/credits/guard";
import { resolveIdentity } from "../../../lib/credits/identity";
import { getSessionUserId } from "../../../lib/supabase/server";
import { runWithCostContext } from "../../../lib/credits/costContext";
import { generateFinalProposalsCall } from "../../../lib/design-engine/openaiClient";
import { FINAL_PROPOSALS_SYSTEM_PROMPT, buildFinalProposalsUserPrompt } from "../../../lib/design-engine/finalPrompt";
import { buildCardPdf, pdfBytesToDataUrl } from "../../../lib/pdfExport";
import type { ConceptInput, DesignConcept, FinalProposal } from "../../../lib/design-engine/conceptTypes";

interface FinalizeBody {
  designId: string;
  concept: DesignConcept;
  info: ConceptInput;
  fingerprint?: string;
}

// Renders 3 finished, print-ready proposals (front + back each) for the
// concept the user picked, via a single OpenAI call, then assembles a PDF
// per proposal. Doesn't spend a second credit — it rides on the designId
// /propose already charged — but is still gated so it can only run once
// per designId (see isDesignAlreadyFinalized) and only for a designId that
// really was charged (isDesignAlreadyCharged), so a stolen or guessed
// designId can't be used to mint free OpenAI calls.
export async function POST(req: NextRequest) {
  const identity = await resolveIdentity(req, null);
  let designId = "";

  try {
    const body = (await req.json()) as FinalizeBody;
    const { concept, info } = body;
    designId = body.designId;

    if (!designId || !concept || !info) {
      return NextResponse.json({ error: "designId, concept and info are required" }, { status: 400 });
    }

    const [charged, alreadyFinalized] = await Promise.all([
      isDesignAlreadyCharged(designId),
      isDesignAlreadyFinalized(designId),
    ]);
    if (!charged) {
      return NextResponse.json(
        { error: "This design was never generated (no matching charge on record)" },
        { status: 403 }
      );
    }
    if (alreadyFinalized) {
      return NextResponse.json(
        { error: "This design was already finalized once" },
        { status: 409 }
      );
    }

    const userId = await getSessionUserId();

    const rawProposals = await runWithCostContext(
      { designId, userId },
      () =>
        generateFinalProposalsCall(
          FINAL_PROPOSALS_SYSTEM_PROMPT,
          buildFinalProposalsUserPrompt(info, concept),
          "high"
        )
    );

    const proposals: FinalProposal[] = await Promise.all(
      rawProposals.map(async ({ front, back }) => {
        const frontImageUrl = `data:image/png;base64,${front}`;
        const backImageUrl = `data:image/png;base64,${back}`;
        const pdfBytes = await buildCardPdf(frontImageUrl, backImageUrl);
        return { frontImageUrl, backImageUrl, pdfUrl: pdfBytesToDataUrl(pdfBytes) };
      })
    );

    await logAttempt(identity, "success", "already_charged", {
      designId,
      side: "final",
    });

    return NextResponse.json({ proposals });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Server error";
    console.error("design-engine/finalize error:", msg);
    await logAttempt(identity, "error", "none", { designId, side: "final", errorMessage: msg });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
