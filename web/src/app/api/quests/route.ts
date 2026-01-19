import { NextResponse } from "next/server";
import { listQuests } from "@/lib/dataStore";

export async function GET() {
  return NextResponse.json({ quests: listQuests() });
}

