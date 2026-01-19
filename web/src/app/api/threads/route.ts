import { NextResponse } from "next/server";
import { analyzeThreads } from "@/lib/dataStore";

export async function GET() {
  return NextResponse.json({ suggestions: analyzeThreads() });
}

