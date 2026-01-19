import { NextResponse } from "next/server";
import {
  getDashboardSnapshot,
  listMembers,
  getActivityFeed,
  listSmartCalls,
  listTimers,
  listKnowledge,
  listQuests,
  getCasinoPoll,
  getCasinoBalances,
  getSocialGraph,
} from "@/lib/dataStore";

export async function GET() {
  const dashboard = getDashboardSnapshot();
  return NextResponse.json({
    dashboard,
    members: listMembers(),
    activity: getActivityFeed(),
    smartCalls: listSmartCalls(),
    timers: listTimers(),
    knowledge: listKnowledge(),
    quests: listQuests(),
    casino: {
      poll: getCasinoPoll(),
      balances: getCasinoBalances(),
    },
    social: getSocialGraph(),
  });
}

