import { NextResponse } from "next/server";
import { spinCasino } from "@/lib/dataStore";

export async function POST(request: Request) {
  const body = await request.json();
  const { memberId } = body ?? {};
  if (!memberId) {
    return NextResponse.json(
      { error: "memberId is required" },
      { status: 400 },
    );
  }
  try {
    const result = spinCasino(memberId);
    return NextResponse.json(result);
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Spin failed" },
      { status: 400 },
    );
  }
}

