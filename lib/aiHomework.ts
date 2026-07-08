// AI Homework Review (PRD Module 17 + AI Strategy "Homework review"). A teacher
// pastes a question + a student's answer; the AI grades it, gives strengths /
// improvements and a model answer. Without a Gemini key, correctness can't be
// judged reliably, so the template path returns honest "needs teacher review"
// feedback instead of a fake grade — same zero-cost fallback idiom as elsewhere.

import { aiEnabled, generateJson, type GeminiSchema } from "./ai";
import { SUBJECT_LABEL } from "./subjects";
import type { GradeLevel, HomeworkReview, HomeworkVerdict, Subject } from "./types";

export interface HomeworkRequest {
  subject: Subject;
  level: GradeLevel;
  question: string;
  studentAnswer: string;
  rubric?: string;         // optional grading notes / expected key points
}

const VERDICTS: HomeworkVerdict[] = ["correct", "partial", "incorrect", "needs_review"];

const SCHEMA: GeminiSchema = {
  type: "OBJECT",
  properties: {
    score: { type: "INTEGER" },
    verdict: { type: "STRING", enum: ["correct", "partial", "incorrect"] },
    strengths: { type: "ARRAY", items: { type: "STRING" } },
    improvements: { type: "ARRAY", items: { type: "STRING" } },
    modelAnswer: { type: "STRING" },
    encouragement: { type: "STRING" },
  },
  required: ["score", "verdict", "strengths", "improvements", "modelAnswer", "encouragement"],
};

const clampScore = (n: unknown): number => {
  const v = typeof n === "number" ? Math.round(n) : NaN;
  return Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 0;
};

// ── Template fallback: no reliable grading without AI, so be honest ─────────
function templateReview(req: HomeworkRequest): HomeworkReview {
  const answered = req.studentAnswer.trim().length > 0;
  return {
    source: "template",
    score: 0,
    verdict: "needs_review",
    strengths: answered
      ? ["นักเรียนส่งคำตอบครบ แสดงถึงความตั้งใจทำงาน"]
      : ["—"],
    improvements: [
      "โหมดสำรองยังตรวจความถูกต้องอัตโนมัติไม่ได้ — ครูควรตรวจทานคำตอบด้วยตนเอง",
      "ตั้งค่า GEMINI_API_KEY ฟรี เพื่อให้ AI ตรวจให้คะแนนและให้ฟีดแบ็กแบบละเอียด",
    ],
    modelAnswer:
      `(โหมดสำรอง) กรุณาเทียบคำตอบของนักเรียนกับเฉลยของครูสำหรับโจทย์: "${req.question.slice(0, 80)}"`,
    encouragement: "ครูพร้อมช่วยเสมอ ลองทบทวนอีกครั้งแล้วเราจะเก่งขึ้นแน่นอน 💪",
  };
}

// ── AI path ─────────────────────────────────────────────────────────────────
export async function reviewHomework(req: HomeworkRequest): Promise<HomeworkReview> {
  if (!aiEnabled()) return templateReview(req);

  const subj = SUBJECT_LABEL[req.subject].th;
  const prompt = `คุณเป็นครูผู้ตรวจการบ้านในโรงเรียนกวดวิชา ตรวจคำตอบของนักเรียนอย่างยุติธรรมและสร้างสรรค์
วิชา: ${subj} | ระดับชั้น: ${req.level}

โจทย์:
${req.question}

คำตอบของนักเรียน:
${req.studentAnswer}
${req.rubric ? `\nเกณฑ์/ประเด็นที่ควรมี:\n${req.rubric}` : ""}

ให้ผลตรวจ (ภาษาไทยทั้งหมด):
- score: คะแนน 0-100 ตามความถูกต้องและความครบถ้วน
- verdict: "correct" (ถูกครบ), "partial" (ถูกบางส่วน), หรือ "incorrect" (ยังไม่ถูก)
- strengths: จุดที่นักเรียนทำได้ดี 1-3 ข้อ
- improvements: สิ่งที่ควรแก้ไข/เพิ่มเติม 1-3 ข้อ อธิบายให้เข้าใจว่าทำไม
- modelAnswer: เฉลยหรือคำตอบตัวอย่างที่ถูกต้อง อธิบายวิธีคิดสั้น ๆ
- encouragement: ประโยคให้กำลังใจ 1 ประโยค

กติกา: ยุติธรรมตามความถูกต้องจริง ให้กำลังใจแม้ตอบผิด ไม่ใช้ถ้อยคำตำหนิ`;

  try {
    const raw = await generateJson<{
      score: number;
      verdict: string;
      strengths: string[];
      improvements: string[];
      modelAnswer: string;
      encouragement: string;
    }>(prompt, SCHEMA);

    const verdict = (VERDICTS.includes(raw.verdict as HomeworkVerdict)
      ? raw.verdict
      : "partial") as HomeworkVerdict;

    return {
      source: "ai",
      score: clampScore(raw.score),
      verdict,
      strengths: raw.strengths ?? [],
      improvements: raw.improvements ?? [],
      modelAnswer: raw.modelAnswer ?? "",
      encouragement: raw.encouragement ?? "",
    };
  } catch {
    return templateReview(req);
  }
}
