import { NextResponse } from "next/server";
import { generateTimetable, DEFAULT_DAYS, DEFAULT_SLOTS, type TimetableRequest } from "@/lib/aiTimetable";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: Partial<TimetableRequest>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const days = Array.isArray(body.days) && body.days.length ? body.days.filter(Boolean) : DEFAULT_DAYS;
  const slots = Array.isArray(body.slots) && body.slots.length ? body.slots.filter(Boolean) : DEFAULT_SLOTS;

  const request: TimetableRequest = {
    sessionsPerWeek: typeof body.sessionsPerWeek === "number" ? body.sessionsPerWeek : 2,
    days,
    slots,
  };

  try {
    return NextResponse.json(await generateTimetable(request));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "scheduling failed" },
      { status: 500 },
    );
  }
}
