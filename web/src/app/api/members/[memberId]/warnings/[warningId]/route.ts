import { NextResponse } from "next/server";
import { sendWarningReminder } from "@/lib/dataStore";

export async function POST(
  _request: Request,
  context: { params: Promise<{ memberId: string; warningId: string }> },
) {
  try {
    const { memberId, warningId } = await context.params;
    const warning = sendWarningReminder(memberId, warningId);
    return NextResponse.json(warning);
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Reminder failed" },
      { status: 400 },
    );
  }
}
