import { NextResponse } from "next/server";
import {
  issueWarning,
  listMembers,
  getDashboardSnapshot,
  getRankLadder,
} from "@/lib/dataStore";

export async function GET() {
  const members = listMembers();
  const dashboard = getDashboardSnapshot();
  const ranks = getRankLadder();
  return NextResponse.json({
    members,
    dashboard,
    ranks,
  });
}

export async function POST(request: Request) {
  const body = await request.json();
  const { memberId, reason, durationDays } = body ?? {};
  if (!memberId || !reason) {
    return NextResponse.json(
      { error: "memberId and reason are required" },
      { status: 400 },
    );
  }
  const warning = issueWarning(memberId, reason, durationDays ?? 7);
  return NextResponse.json({ warning });
}

