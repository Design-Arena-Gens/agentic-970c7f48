import { NextResponse } from "next/server";
import { listTimers, upsertTimer } from "@/lib/dataStore";

export async function GET() {
  return NextResponse.json({ timers: listTimers() });
}

export async function POST(request: Request) {
  const body = await request.json();
  const { id, title, eventType, startTime, eventTime, location, responsibleRole } =
    body ?? {};
  if (!title || !eventType || !eventTime || !location || !responsibleRole) {
    return NextResponse.json(
      { error: "title, eventType, eventTime, location, responsibleRole are required" },
      { status: 400 },
    );
  }
  const timer = upsertTimer({
    id,
    title,
    eventType,
    startTime: startTime ?? new Date().toISOString(),
    eventTime,
    location,
    responsibleRole,
  });
  return NextResponse.json(timer);
}

