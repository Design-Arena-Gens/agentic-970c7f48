import { NextResponse } from "next/server";
import { getCasinoBalances } from "@/lib/dataStore";

export async function GET() {
  return NextResponse.json({ balances: getCasinoBalances() });
}

