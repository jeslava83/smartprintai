import { NextRequest, NextResponse } from "next/server";
import { recordUserFeedback } from "../../../lib/design-engine/learning";

export async function POST(req: NextRequest) {
  try {
    const { generationId, choice } = await req.json();
    if (!generationId || !["selected", "regenerated"].includes(choice)) {
      return NextResponse.json(
        { error: "generationId and a valid choice ('selected' | 'regenerated') are required" },
        { status: 400 }
      );
    }
    const record = await recordUserFeedback(generationId, choice);
    if (!record) return NextResponse.json({ error: "generationId not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Server error";
    console.error("design-engine/feedback error:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
