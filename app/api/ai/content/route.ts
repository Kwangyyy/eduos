import { NextResponse } from "next/server";
import { generateContent, type ContentRequest } from "@/lib/aiContent";
import { saveGeneratedContent } from "@/lib/store";
import { currentActor } from "@/lib/auth";
import { SUBJECTS } from "@/lib/subjects";
import type { Subject } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: Partial<ContentRequest>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const subject = body.subject;
  const topic = (body.topic ?? "").trim();
  if (!subject || !SUBJECTS.includes(subject as Subject)) {
    return NextResponse.json({ error: "Missing or invalid subject" }, { status: 400 });
  }
  if (!topic) {
    return NextResponse.json({ error: "Missing topic" }, { status: 400 });
  }

  const request: ContentRequest = {
    subject: subject as Subject,
    level: body.level ?? "ม.3",
    topic,
    numQuestions: body.numQuestions ?? 5,
  };

  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const content = await generateContent(request);
    await saveGeneratedContent(actor.tenantId, content);
    return NextResponse.json(content);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "generation failed" },
      { status: 500 },
    );
  }
}
