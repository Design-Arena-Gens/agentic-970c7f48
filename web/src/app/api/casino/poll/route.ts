import { NextResponse } from "next/server";
import { getCasinoPoll, respondCasinoPoll } from "@/lib/dataStore";

export async function GET() {
  return NextResponse.json(getCasinoPoll());
}

export async function POST(request: Request) {
  const body = await request.json();
  const { memberId, consent } = body ?? {};
  if (!memberId || typeof consent !== "boolean") {
    return NextResponse.json(
      { error: "memberId and consent are required" },
      { status: 400 },
    );
  }
  const poll = respondCasinoPoll(memberId, consent);
  return NextResponse.json(poll);
}

