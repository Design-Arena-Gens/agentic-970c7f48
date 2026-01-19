import { NextResponse } from "next/server";
import { listKnowledge } from "@/lib/dataStore";

export async function GET() {
  return NextResponse.json({ articles: listKnowledge() });
}

