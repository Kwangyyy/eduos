// AI Content Generator (PRD Module 23). Given subject/level/topic, produce a
// lesson outline + a multiple-choice quiz (with answer keys & explanations) +
// a short worksheet. Falls back to a deterministic template when no Gemini key
// is configured — same idiom as `ruleBasedBrief` in AI Profit Lab.

import { aiEnabled, generateJson, type GeminiSchema } from "./ai";
import { SUBJECT_LABEL } from "./subjects";
import type { GeneratedContent, GradeLevel, QuizQuestion, Subject } from "./types";

export interface ContentRequest {
  subject: Subject;
  level: GradeLevel;
  topic: string;
  numQuestions: number; // 1–10
}

const CONTENT_SCHEMA: GeminiSchema = {
  type: "OBJECT",
  properties: {
    lessonObjectives: { type: "ARRAY", items: { type: "STRING" } },
    lessonOutline: { type: "ARRAY", items: { type: "STRING" } },
    quiz: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          choices: { type: "ARRAY", items: { type: "STRING" } },
          answerIndex: { type: "INTEGER" },
          explanation: { type: "STRING" },
        },
        required: ["question", "choices", "answerIndex", "explanation"],
      },
    },
    worksheet: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["lessonObjectives", "lessonOutline", "quiz", "worksheet"],
};

function id(): string {
  return `gc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const clampQuestions = (n: number): number => Math.max(1, Math.min(10, Math.round(n || 5)));

// ── Deterministic template fallback (no API key needed) ─────────────────────
function templateContent(req: ContentRequest): GeneratedContent {
  const n = clampQuestions(req.numQuestions);
  const subj = SUBJECT_LABEL[req.subject].th;

  const quiz: QuizQuestion[] = Array.from({ length: n }, (_, i) => ({
    question: `ข้อ ${i + 1}: ข้อใดอธิบายเรื่อง "${req.topic}" ในวิชา${subj} (${req.level}) ได้ถูกต้องที่สุด?`,
    choices: [
      `แนวคิดหลักของ ${req.topic} (คำตอบตัวอย่าง)`,
      `แนวคิดที่ไม่เกี่ยวข้องกับ ${req.topic}`,
      `นิยามที่คลาดเคลื่อนของ ${req.topic}`,
      `กรณีพิเศษที่ใช้ไม่ได้ทั่วไป`,
    ],
    answerIndex: 0,
    explanation:
      `ตัวเลือกแรกตรงกับแนวคิดหลักของ "${req.topic}" ครูสามารถแก้ไขคำถาม/คำตอบให้เข้ากับเนื้อหาจริงได้ ` +
      `(นี่คือแม่แบบอัตโนมัติ — ตั้งค่า GEMINI_API_KEY ฟรีเพื่อให้ AI สร้างข้อสอบเต็มรูปแบบ)`,
  }));

  return {
    id: id(),
    tenantId: "",
    subject: req.subject,
    level: req.level,
    topic: req.topic,
    createdAt: new Date().toISOString(),
    source: "template",
    lessonObjectives: [
      `นักเรียนอธิบายแนวคิดพื้นฐานของ "${req.topic}" ได้`,
      `นักเรียนนำ "${req.topic}" ไปใช้แก้โจทย์อย่างง่ายได้`,
      `นักเรียนเชื่อมโยง "${req.topic}" กับสถานการณ์จริงได้`,
    ],
    lessonOutline: [
      `นำเข้าสู่บทเรียน: ทบทวนความรู้เดิมที่เกี่ยวข้องกับ ${req.topic}`,
      `อธิบายนิยามและหลักการสำคัญของ ${req.topic}`,
      `ยกตัวอย่างและสาธิตวิธีทำทีละขั้น`,
      `ให้นักเรียนฝึกทำแบบฝึกหัดเป็นคู่`,
      `สรุปบทเรียนและมอบหมายแบบฝึกหัดกลับบ้าน`,
    ],
    quiz,
    worksheet: [
      `อธิบายด้วยคำพูดของตัวเองว่า "${req.topic}" คืออะไร`,
      `ยกตัวอย่างการใช้ "${req.topic}" มา 1 ตัวอย่าง พร้อมแสดงวิธีทำ`,
      `โจทย์ท้าทาย: ออกแบบปัญหา 1 ข้อเกี่ยวกับ "${req.topic}" ให้เพื่อนแก้`,
    ],
  };
}

// ── AI path ─────────────────────────────────────────────────────────────────
export async function generateContent(req: ContentRequest): Promise<GeneratedContent> {
  if (!aiEnabled()) return templateContent(req);

  const n = clampQuestions(req.numQuestions);
  const subj = SUBJECT_LABEL[req.subject].th;
  const prompt = `คุณเป็นครูผู้เชี่ยวชาญในโรงเรียนกวดวิชาไทย ออกแบบสื่อการสอนสำหรับ:
วิชา: ${subj}
ระดับชั้น: ${req.level}
หัวข้อ: ${req.topic}

สร้างเนื้อหาต่อไปนี้ (ภาษาไทยทั้งหมด):
- lessonObjectives: จุดประสงค์การเรียนรู้ 3 ข้อ วัดผลได้จริง
- lessonOutline: ลำดับการสอน 5 ขั้น กระชับ ปฏิบัติได้จริงในคาบเรียน
- quiz: ข้อสอบปรนัย ${n} ข้อ แต่ละข้อมี 4 ตัวเลือก (choices), answerIndex คือดัชนี 0-based ของคำตอบที่ถูก, และ explanation อธิบายว่าทำไมถึงถูก
- worksheet: แบบฝึกหัด/คำถามอัตนัยสั้น ๆ 3 ข้อ ให้นักเรียนฝึกคิด

กติกา:
- เนื้อหาต้องเหมาะกับระดับชั้น ${req.level} และตรงกับหัวข้อ "${req.topic}" จริง ๆ
- คำถามต้องถูกต้องทางวิชาการ และมีคำตอบที่ถูกเพียงข้อเดียว
- answerIndex ต้องอยู่ในช่วง 0-3 และตรงกับตัวเลือกที่ถูก`;

  try {
    const raw = await generateJson<{
      lessonObjectives: string[];
      lessonOutline: string[];
      quiz: QuizQuestion[];
      worksheet: string[];
    }>(prompt, CONTENT_SCHEMA);

    const quiz = (raw.quiz ?? [])
      .slice(0, n)
      .map((q) => ({
        question: q.question ?? "",
        choices: Array.isArray(q.choices) ? q.choices.slice(0, 4) : [],
        answerIndex: Math.max(0, Math.min(3, Math.round(q.answerIndex ?? 0))),
        explanation: q.explanation ?? "",
      }))
      .filter((q) => q.question && q.choices.length === 4);

    if (quiz.length === 0) return templateContent(req);

    return {
      id: id(),
      tenantId: "",
      subject: req.subject,
      level: req.level,
      topic: req.topic,
      createdAt: new Date().toISOString(),
      source: "ai",
      lessonObjectives: raw.lessonObjectives ?? [],
      lessonOutline: raw.lessonOutline ?? [],
      quiz,
      worksheet: raw.worksheet ?? [],
    };
  } catch {
    // Gemini unavailable (overload/rate-limit) — fall back so the tool still works.
    return templateContent(req);
  }
}
