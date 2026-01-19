import { NextResponse } from "next/server";
import { getMember, promoteMember } from "@/lib/dataStore";

export async function GET(
  _request: Request,
  context: { params: Promise<{ memberId: string }> },
) {
  const { memberId } = await context.params;
  const member = getMember(memberId);
  if (!member) {
    return NextResponse.json({ error: "Member not found" }, { status: 404 });
  }
  return NextResponse.json(member);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ memberId: string }> },
) {
  const { memberId } = await context.params;
  const { action } = await request.json();
  if (action === "promote") {
    try {
      const result = promoteMember(memberId);
      return NextResponse.json(result);
    } catch (error: unknown) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Promotion failed" },
        { status: 400 },
      );
    }
  }
  return NextResponse.json(
    { error: "Unsupported action" },
    { status: 400 },
  );
}
