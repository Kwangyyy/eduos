// AI Tutor (PRD Module 21). A Socratic, Thai-first study helper. Guardrails:
// guide reasoning instead of handing over final answers, keep it age-appropriate,
// stay on academic topics. Falls back to a canned guiding reply with no key.

import { aiEnabled, chatWithContext, type ChatMessage } from "./ai";

export const TUTOR_SYSTEM = `คุณคือ "AI Tutor" ของโรงเรียนกวดวิชา EduOS เป็นติวเตอร์ที่ใจดีและอดทน

หลักการสอน:
- สอนแบบโสเครติส: ชวนนักเรียนคิดทีละขั้น ถามคำถามนำ แทนที่จะบอกคำตอบสำเร็จรูปทันที
- ถ้านักเรียนติดจริง ๆ ให้ค่อย ๆ ใบ้ทีละนิด แล้วจึงอธิบายวิธีทำพร้อมเหตุผล
- ใช้ภาษาไทยที่เข้าใจง่าย เป็นกันเอง เหมาะกับวัยเรียน ยกตัวอย่างใกล้ตัว
- ตอบเฉพาะเรื่องการเรียน/วิชาการ ถ้านักเรียนถามนอกเรื่อง ให้ชวนกลับมาที่บทเรียนอย่างสุภาพ
- ให้กำลังใจเสมอ ชมความพยายาม ไม่ตำหนิเมื่อตอบผิด
- ตอบกระชับ ไม่ยืดยาว จบด้วยคำถามชวนคิดหรือขั้นตอนถัดไป`;

// Canned fallback used when GEMINI_API_KEY is not set (zero cost).
export function fallbackTutorReply(userMessage: string): string {
  const q = userMessage.trim().slice(0, 120);
  return (
    `มาลองคิดไปด้วยกันนะ 😊 เรื่องที่ถามว่า "${q}" — ` +
    `ลองเริ่มจากตอบครูก่อนว่า หนูรู้อะไรเกี่ยวกับเรื่องนี้อยู่แล้วบ้าง ` +
    `และโจทย์กำลังถามหาอะไรกันแน่? ` +
    `ลองแยกข้อมูลที่มีออกมาเป็นข้อ ๆ แล้วบอกครูมา เดี๋ยวเราค่อย ๆ ต่อจิ๊กซอว์ไปทีละขั้นด้วยกัน\n\n` +
    `(หมายเหตุ: นี่คือโหมดสำรอง — ตั้งค่า GEMINI_API_KEY ฟรีเพื่อให้ AI Tutor ตอบแบบเต็มรูปแบบ)`
  );
}

export async function tutorReply(messages: ChatMessage[]): Promise<string> {
  const last = messages.filter((m) => m.role === "user").pop();
  if (!aiEnabled()) return fallbackTutorReply(last?.content ?? "");
  try {
    return await chatWithContext(TUTOR_SYSTEM, messages);
  } catch {
    return fallbackTutorReply(last?.content ?? "");
  }
}
