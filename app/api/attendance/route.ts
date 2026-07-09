import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAttendance, getCourse, upsertAttendance } from "@/lib/store";
import type { AttendanceRecord, Role } from "@/lib/types";

export const dynamic = "force-dynamic";

const STAFF: Role[] = ["owner", "director", "teacher"];

async function requireStaff(): Promise<boolean> {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: Role } | undefined)?.role;
  return !!role && STAFF.includes(role);
}

export async function GET(req: Request) {
  if (!(await requireStaff())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const courseId = searchParams.get("courseId") ?? "";
  const date = searchParams.get("date") ?? "";
  if (!getCourse(courseId) || !date) {
    return NextResponse.json({ error: "Missing courseId or date" }, { status: 400 });
  }

  const marks: Record<string, AttendanceRecord["status"]> = {};
  for (const r of getAttendance(courseId)) {
    if (r.date === date) marks[r.studentId] = r.status;
  }
  return NextResponse.json({ marks });
}

export async function POST(req: Request) {
  if (!(await requireStaff())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let body: { courseId?: string; date?: string; marks?: Record<string, AttendanceRecord["status"]> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { courseId, date, marks } = body;
  if (!courseId || !getCourse(courseId) || !date || !marks) {
    return NextResponse.json({ error: "Missing courseId, date or marks" }, { status: 400 });
  }

  upsertAttendance(courseId, date, marks);
  return NextResponse.json({ ok: true, saved: Object.keys(marks).length });
}
