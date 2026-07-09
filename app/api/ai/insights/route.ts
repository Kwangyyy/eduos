import { NextResponse } from "next/server";
import { generateClassInsight } from "@/lib/aiInsights";
import { getCourse } from "@/lib/store";
import { currentActor } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { courseId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const courseId = body.courseId ?? "";
  // Cross-tenant guard: the course must belong to the caller's tenant.
  if (!(await getCourse(actor.tenantId, courseId))) {
    return NextResponse.json({ error: "Unknown course" }, { status: 400 });
  }

  try {
    const insight = await generateClassInsight(actor.tenantId, courseId);
    return NextResponse.json(insight);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "insights failed" },
      { status: 500 },
    );
  }
}
