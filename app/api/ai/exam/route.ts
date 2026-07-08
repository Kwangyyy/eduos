import { NextResponse } from "next/server";
import { generateExam, type ExamRequest } from "@/lib/aiExam";
import { SUBJECTS } from "@/lib/subjects";
import type { Difficulty, Subject } from "@/lib/types";

export const dynamic = "force-dynamic";

const DIFFS: Difficulty[] = ["easy", "medium", "hard", "mixed"];

export async function POST(req: Request) {
  let body: Partial<ExamRequest>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const scope = (body.scope ?? "").trim();
  if (!scope) {
    return NextResponse.json({ error: "Missing scope" }, { status: 400 });
  }

  const request: ExamRequest = {
    subject: SUBJECTS.includes(body.subject as Subject) ? (body.subject as Subject) : "math",
    level: body.level ?? "ม.3",
    scope,
    mcqCount: body.mcqCount ?? 5,
    shortCount: body.shortCount ?? 3,
    difficulty: DIFFS.includes(body.difficulty as Difficulty) ? (body.difficulty as Difficulty) : "mixed",
  };

  try {
    return NextResponse.json(await generateExam(request));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "generation failed" },
      { status: 500 },
    );
  }
}
