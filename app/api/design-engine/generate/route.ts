import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type { DesignInput } from "../../../lib/design-engine/types";
import { getIndustryProfile } from "../../../lib/design-engine/knowledgeBase";
import { analyzeAndSelect } from "../../../lib/design-engine/analysis";
import { chooseArtDirection } from "../../../lib/design-engine/artDirection";
import { buildCreativeBrief } from "../../../lib/design-engine/creativeBrief";
import { runDesignPipeline } from "../../../lib/design-engine/orchestrator";
import { guardAndConsume, refundCredit, logAttempt, CreditType } from "../../../lib/credits/guard";
import { runWithCostContext } from "../../../lib/credits/costContext";
import { CallerIdentity } from "../../../lib/credits/identity";

type GenerateBody = DesignInput & { fingerprint?: string; designId?: string };

export async function POST(req: NextRequest) {
  let identity: CallerIdentity | null = null;
  let creditType: CreditType | "already_charged" | null = null;
  let designId = "";
  let input: GenerateBody | null = null;

  try {
    input = (await req.json()) as GenerateBody;
    if (!input.company || !input.industry || !input.side) {
      return NextResponse.json(
        { error: "company, industry, and side are required" },
        { status: 400 }
      );
    }

    // A design is a front+back pair. The client mints one designId when the
    // user clicks "Generar" and reuses it for the automatic back-side call;
    // "Regenerar" always sends a fresh one. See lib/credits/guard.ts for how
    // that maps to "1 credit = 1 design" instead of "1 credit = 1 image".
    designId = input.designId || randomUUID();

    const guard = await guardAndConsume(req, input.fingerprint, {
      designId,
      industry: input.industry,
      side: input.side,
    });

    if (guard.blocked) {
      // Credit or rate-limit gate failed — OpenAI is never called past this
      // point. The frontend uses `code` to decide which modal to open.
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

    const recordId = randomUUID();
    const currentInput = input;

    const { record, brief, personality } = await runWithCostContext(
      { designId, userId: identity.userId },
      async () => {
        // Stage 12 (read side) — pull whatever this industry has learned so far.
        const profile = await getIndustryProfile(currentInput.industry);
        // Stages 1-2
        const { personality, style } = await analyzeAndSelect(currentInput, profile);
        // Stage 5
        const direction = chooseArtDirection(currentInput.industry, currentInput.preferredStyle, profile);
        // Stage 6
        const brief = buildCreativeBrief(currentInput, personality, style, direction, profile);
        // Stages 7-11 (build prompt, generate, grade, persist)
        const record = await runDesignPipeline(brief, currentInput.side, "high", recordId);
        return { record, brief, personality };
      }
    );

    await logAttempt(identity, "success", creditType, {
      designId,
      industry: input.industry,
      side: input.side,
    });

    return NextResponse.json({
      generationId: record.id,
      designId,
      imageUrl: record.imageUrl,
      score: record.score,
      belowThreshold: record.belowThreshold,
      brief: {
        style: brief.style,
        palette: brief.palette,
        typography: brief.typography,
        composition: brief.composition,
        cta: brief.cta,
        personality,
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Server error";
    console.error("design-engine/generate error:", msg);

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
        side: input?.side,
        errorMessage: msg,
      });
    }

    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
