import { NextResponse } from "next/server";
import { createSmartCall, listSmartCalls, resolveSmartCall } from "@/lib/dataStore";

export async function GET() {
  return NextResponse.json({ calls: listSmartCalls() });
}

export async function POST(request: Request) {
  const body = await request.json();
  const { type, rolesPinged, targetLocation, notes, status, callId, action } =
    body ?? {};

  if (action === "resolve" && callId && status) {
    try {
      const call = resolveSmartCall(callId, status);
      return NextResponse.json(call);
    } catch (error: unknown) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Unable to update call" },
        { status: 400 },
      );
    }
  }

  if (!type || !rolesPinged || !targetLocation) {
    return NextResponse.json(
      { error: "type, rolesPinged and targetLocation are required" },
      { status: 400 },
    );
  }
  const call = createSmartCall({
    type,
    rolesPinged,
    targetLocation,
    notes: notes ?? "",
    status,
  });
  return NextResponse.json(call);
}

