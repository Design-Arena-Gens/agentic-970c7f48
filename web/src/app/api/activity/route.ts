import { NextResponse } from "next/server";
import { getActivityFeed, logActivity } from "@/lib/dataStore";

export async function GET() {
  const activity = getActivityFeed();
  return NextResponse.json({ activity });
}

export async function POST(request: Request) {
  const body = await request.json();
  const { memberId, date, voiceMinutes, chatMessages, missionPoints } = body ?? {};
  if (!memberId || !date) {
    return NextResponse.json(
      { error: "memberId and date are required" },
      { status: 400 },
    );
  }
  const snapshot = logActivity({
    memberId,
    date,
    voiceMinutes: voiceMinutes ?? 0,
    chatMessages: chatMessages ?? 0,
    missionPoints: missionPoints ?? 0,
  });
  return NextResponse.json({ snapshot });
}

