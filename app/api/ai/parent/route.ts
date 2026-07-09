import { NextResponse } from "next/server";
import { draftParentMessage, type ParentRequest } from "@/lib/aiParent";
import { currentActor } from "@/lib/auth";
import type { ParentIntent } from "@/lib/types";

export const dynamic = "force-dynamic";

const INTENTS: ParentIntent[] = ["progress", "absence", "exam", "praise", "custom"];

export async function POST(req: Request) {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: Partial<ParentRequest>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.studentId) {
    return NextResponse.json({ error: "Missing studentId" }, { status: 400 });
  }

  const request: ParentRequest = {
    tenantId: actor.tenantId,
    studentId: body.studentId,
    courseId: body.courseId,
    intent: INTENTS.includes(body.intent as ParentIntent) ? (body.intent as ParentIntent) : "progress",
    customNote: (body.customNote ?? "").trim() || undefined,
  };

  try {
    const msg = await draftParentMessage(request);
    if (!msg) return NextResponse.json({ error: "Unknown student" }, { status: 400 });
    return NextResponse.json(msg);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "draft failed" },
      { status: 500 },
    );
  }
}
