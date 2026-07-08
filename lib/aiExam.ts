// AI Exam Generator (PRD Module 19). Produces a full mock-exam paper: a
// multiple-choice section + a short-answer section, with marks, a suggested
// duration and a full answer key. Distinct from AI Content (which makes a lesson
// + a short quiz). Template fallback keeps it zero-cost with no Gemini key.

import { aiEnabled, generateJson, type GeminiSchema } from "./ai";
import { SUBJECT_LABEL } from "./subjects";
import type { Difficulty, ExamPaper, ExamSection, GradeLevel, Subject } from "./types";

export interface ExamRequest {
  subject: Subject;
  level: GradeLevel;
  scope: string;         // topics covered, e.g. "สมการกำลังสอง, พาราโบลา"
  mcqCount: number;      // 1–20
  shortCount: number;    // 0–10
  difficulty: Difficulty;
}

const MCQ_MARK = 1;
const SHORT_MARK = 3;

const clamp = (n: number, lo: number, hi: number, fb: number): number => {
  const v = Math.round(Number.isFinite(n) ? n : fb);
  return Math.max(lo, Math.min(hi, v));
};

const DIFF_TH: Record<Difficulty, string> = {
  easy: "ง่าย (ปูพื้นฐาน)",
  medium: "ปานกลาง",
  hard: "ยาก (ท้าทาย/ข้อสอบแข่งขัน)",
  mixed: "คละระดับ ง่าย-กลาง-ยาก",
};

const SCHEMA: GeminiSchema = {
  type: "OBJECT",
  properties: {
    sections: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          title: { type: "STRING" },
          instruction: { type: "STRING" },
          items: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                prompt: { type: "STRING" },
                choices: { type: "ARRAY", items: { type: "STRING" } },
                answer: { type: "STRING" },
                marks: { type: "INTEGER" },
              },
              required: ["prompt", "answer", "marks"],
            },
          },
        },
        required: ["id", "title", "instruction", "items"],
      },
    },
  },
  required: ["sections"],
};

function totalMarks(sections: ExamSection[]): number {
  return sections.reduce((sum, s) => sum + s.items.reduce((a, it) => a + (it.marks || 0), 0), 0);
}

// Rough time budget: MCQ ~1.5 min, short-answer ~4 min each.
function durationFor(mcq: number, short: number): number {
  return Math.max(15, Math.round(mcq * 1.5 + short * 4));
}

// ── Deterministic template fallback ─────────────────────────────────────────
function templateExam(req: ExamRequest): ExamPaper {
  const mcq = clamp(req.mcqCount, 1, 20, 5);
  const short = clamp(req.shortCount, 0, 10, 3);
  const subj = SUBJECT_LABEL[req.subject].th;

  const sections: ExamSection[] = [
    {
      id: "mcq",
      title: "ตอนที่ 1: ปรนัย (เลือกตอบ)",
      instruction: `เลือกคำตอบที่ถูกต้องที่สุดเพียงข้อเดียว (ข้อละ ${MCQ_MARK} คะแนน)`,
      items: Array.from({ length: mcq }, (_, i) => ({
        prompt: `ข้อ ${i + 1}: ข้อใดถูกต้องเกี่ยวกับ "${req.scope}" ในวิชา${subj} (${req.level})?`,
        choices: [
          `แนวคิดหลักของ ${req.scope} (คำตอบตัวอย่าง)`,
          `แนวคิดที่ไม่เกี่ยวข้อง`,
          `นิยามที่คลาดเคลื่อน`,
          `กรณีพิเศษที่ใช้ไม่ได้ทั่วไป`,
        ],
        answer: "ก",
        marks: MCQ_MARK,
      })),
    },
  ];

  if (short > 0) {
    sections.push({
      id: "short",
      title: "ตอนที่ 2: อัตนัย (แสดงวิธีทำ)",
      instruction: `แสดงวิธีทำอย่างละเอียด (ข้อละ ${SHORT_MARK} คะแนน)`,
      items: Array.from({ length: short }, (_, i) => ({
        prompt: `ข้อ ${i + 1}: จงอธิบาย/แก้โจทย์เกี่ยวกับ "${req.scope}" พร้อมแสดงวิธีทำ`,
        answer:
          `(โหมดสำรอง) ครูเติมเฉลยและเกณฑ์การให้คะแนนได้ — ตั้งค่า GEMINI_API_KEY ฟรีเพื่อให้ AI ออกข้อสอบและเฉลยเต็มรูปแบบ`,
        marks: SHORT_MARK,
      })),
    });
  }

  return {
    source: "template",
    title: `ข้อสอบ${subj} ${req.level} — ${req.scope}`,
    subject: req.subject,
    level: req.level,
    scope: req.scope,
    difficulty: req.difficulty,
    totalMarks: totalMarks(sections),
    durationMin: durationFor(mcq, short),
    sections,
  };
}

// ── AI path ─────────────────────────────────────────────────────────────────
export async function generateExam(req: ExamRequest): Promise<ExamPaper> {
  const mcq = clamp(req.mcqCount, 1, 20, 5);
  const short = clamp(req.shortCount, 0, 10, 3);
  if (!aiEnabled()) return templateExam(req);

  const subj = SUBJECT_LABEL[req.subject].th;
  const prompt = `คุณเป็นครูผู้ออกข้อสอบในโรงเรียนกวดวิชาไทย ออกข้อสอบเสมือนจริง 1 ชุด
วิชา: ${subj} | ระดับชั้น: ${req.level}
ขอบเขตเนื้อหา: ${req.scope}
ระดับความยาก: ${DIFF_TH[req.difficulty]}

โครงสร้างข้อสอบ (ภาษาไทยทั้งหมด):
- ตอนที่ 1 (id:"mcq"): ปรนัย ${mcq} ข้อ ข้อละ ${MCQ_MARK} คะแนน แต่ละข้อมี choices 4 ตัวเลือก และ answer ระบุตัวเลือกที่ถูก (เช่น "ก") พร้อม marks=${MCQ_MARK}
${short > 0 ? `- ตอนที่ 2 (id:"short"): อัตนัยแสดงวิธีทำ ${short} ข้อ ข้อละ ${SHORT_MARK} คะแนน โดย answer คือเฉลย/แนวทางการให้คะแนน พร้อม marks=${SHORT_MARK}` : ""}

กติกา:
- คำถามต้องถูกต้องทางวิชาการ ตรงขอบเขต "${req.scope}" และเหมาะกับระดับ ${req.level}
- ปรนัยมีคำตอบถูกเพียงข้อเดียว
- ใส่ instruction (คำสั่ง) ของแต่ละตอนให้ชัดเจน`;

  try {
    const raw = await generateJson<{ sections: ExamSection[] }>(prompt, SCHEMA);
    const sections = (raw.sections ?? [])
      .map((s) => ({
        id: s.id || "sec",
        title: s.title || "",
        instruction: s.instruction || "",
        items: (s.items ?? []).map((it) => ({
          prompt: it.prompt ?? "",
          choices: Array.isArray(it.choices) && it.choices.length ? it.choices.slice(0, 4) : undefined,
          answer: it.answer ?? "",
          marks: typeof it.marks === "number" ? it.marks : MCQ_MARK,
        })).filter((it) => it.prompt),
      }))
      .filter((s) => s.items.length > 0);

    if (sections.length === 0) return templateExam(req);

    return {
      source: "ai",
      title: `ข้อสอบ${subj} ${req.level} — ${req.scope}`,
      subject: req.subject,
      level: req.level,
      scope: req.scope,
      difficulty: req.difficulty,
      totalMarks: totalMarks(sections),
      durationMin: durationFor(mcq, short),
      sections,
    };
  } catch {
    return templateExam(req);
  }
}
