import { NextResponse } from "next/server";
import { getSocialGraph, updateSocialEdge } from "@/lib/dataStore";

export async function GET() {
  return NextResponse.json(getSocialGraph());
}

export async function POST(request: Request) {
  const body = await request.json();
  const { source, target, weightDelta } = body ?? {};
  if (!source || !target || typeof weightDelta !== "number") {
    return NextResponse.json(
      { error: "source, target and weightDelta are required" },
      { status: 400 },
    );
  }
  const graph = updateSocialEdge(source, target, weightDelta);
  return NextResponse.json(graph);
}

