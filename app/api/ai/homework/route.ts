import { NextResponse } from "next/server";
import { reviewHomework, type HomeworkRequest } from "@/lib/aiHomework";
import { SUBJECTS } from "@/lib/subjects";
import type { Subject } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: Partial<HomeworkRequest>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const question = (body.question ?? "").trim();
  const studentAnswer = (body.studentAnswer ?? "").trim();
  if (!question || !studentAnswer) {
    return NextResponse.json({ error: "Missing question or studentAnswer" }, { status: 400 });
  }

  const request: HomeworkRequest = {
    subject: SUBJECTS.includes(body.subject as Subject) ? (body.subject as Subject) : "math",
    level: body.level ?? "ม.3",
    question,
    studentAnswer,
    rubric: (body.rubric ?? "").trim() || undefined,
  };

  try {
    return NextResponse.json(await reviewHomework(request));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "review failed" },
      { status: 500 },
    );
  }
}
