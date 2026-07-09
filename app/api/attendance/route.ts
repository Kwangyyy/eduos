import { NextResponse } from "next/server";
import { currentActor } from "@/lib/auth";
import { getAttendance, getCourse, upsertAttendance } from "@/lib/store";
import type { AttendanceRecord, Role } from "@/lib/types";

export const dynamic = "force-dynamic";

const STAFF: Role[] = ["owner", "director", "teacher"];

export async function GET(req: Request) {
  const actor = await currentActor();
  if (!actor || !STAFF.includes(actor.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const courseId = searchParams.get("courseId") ?? "";
  const date = searchParams.get("date") ?? "";
  if (!(await getCourse(actor.tenantId, courseId)) || !date) {
    return NextResponse.json({ error: "Missing courseId or date" }, { status: 400 });
  }

  const marks: Record<string, AttendanceRecord["status"]> = {};
  for (const r of await getAttendance(actor.tenantId, courseId)) {
    if (r.date === date) marks[r.studentId] = r.status;
  }
  return NextResponse.json({ marks });
}

export async function POST(req: Request) {
  const actor = await currentActor();
  if (!actor || !STAFF.includes(actor.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let body: { courseId?: string; date?: string; marks?: Record<string, AttendanceRecord["status"]> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { courseId, date, marks } = body;
  // Cross-tenant guard: course must belong to the caller's tenant.
  if (!courseId || !(await getCourse(actor.tenantId, courseId)) || !date || !marks) {
    return NextResponse.json({ error: "Missing courseId, date or marks" }, { status: 400 });
  }

  await upsertAttendance(actor.tenantId, courseId, date, marks);
  return NextResponse.json({ ok: true, saved: Object.keys(marks).length });
}
