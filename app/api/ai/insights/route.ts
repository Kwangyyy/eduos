import { NextResponse } from "next/server";
import { generateClassInsight } from "@/lib/aiInsights";
import { getCourse } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { courseId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const courseId = body.courseId ?? "";
  if (!getCourse(courseId)) {
    return NextResponse.json({ error: "Unknown course" }, { status: 400 });
  }

  try {
    const insight = await generateClassInsight(courseId);
    return NextResponse.json(insight);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "insights failed" },
      { status: 500 },
    );
  }
}
