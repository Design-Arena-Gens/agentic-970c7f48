import { NextResponse } from "next/server";
import { submitQuestProof } from "@/lib/dataStore";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const formData = await request.formData();
  const questId = formData.get("questId");
  const memberId = formData.get("memberId");
  if (!questId || !memberId) {
    return NextResponse.json(
      { error: "questId and memberId are required" },
      { status: 400 },
    );
  }
  const file = formData.get("proof");
  let proofUrl = "";
  if (file instanceof File) {
    const buffer = Buffer.from(await file.arrayBuffer());
    proofUrl = `data:${file.type};base64,${buffer.toString("base64")}`;
  }
  try {
    const submission = submitQuestProof(
      questId.toString(),
      memberId.toString(),
      proofUrl,
    );
    return NextResponse.json(submission);
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Submission failed" },
      { status: 400 },
    );
  }
}

