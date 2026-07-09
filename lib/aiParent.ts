// AI Parent Communicator (PRD §12 + Notifications). Drafts a warm, professional
// message to a parent, grounded in the student's REAL data (avg score, attendance,
// risk). Template fallback keeps it zero-cost; a Gemini key upgrades the prose.

import { aiEnabled, chatWithContext } from "./ai";
import {
  getAttendance,
  getCourse,
  getCoursesForStudent,
  getScores,
  getStudent,
} from "./store";
import type { ParentIntent, ParentMessage, RiskLevel } from "./types";

export interface ParentRequest {
  tenantId: string;
  studentId: string;
  courseId?: string;      // defaults to the student's first enrolled course
  intent: ParentIntent;
  customNote?: string;    // used when intent === "custom"
}

interface Metrics {
  studentName: string;
  nickname: string;
  guardian: string;
  courseName: string;
  avgScorePct: number;
  attendancePct: number;
  risk: RiskLevel;
}

async function computeMetrics(req: ParentRequest): Promise<Metrics | null> {
  const { tenantId } = req;
  const student = await getStudent(tenantId, req.studentId);
  if (!student) return null;

  const courses = await getCoursesForStudent(tenantId, req.studentId);
  const course = (req.courseId ? await getCourse(tenantId, req.courseId) : undefined) || courses[0];
  const courseId = course?.id ?? "";

  const scores = await getScores(tenantId, courseId, req.studentId);
  const avgScorePct = scores.length
    ? Math.round((scores.reduce((a, r) => a + r.score / r.max, 0) / scores.length) * 100)
    : 0;

  const att = await getAttendance(tenantId, courseId, req.studentId);
  const present = att.filter((a) => a.status !== "absent").length;
  const attendancePct = att.length ? Math.round((present / att.length) * 100) : 100;

  const hasScores = scores.length > 0;
  let risk: RiskLevel = "low";
  if ((hasScores && avgScorePct < 50) || attendancePct < 70) risk = "high";
  else if ((hasScores && avgScorePct < 65) || attendancePct < 85) risk = "medium";

  return {
    studentName: student.name,
    nickname: student.nickname,
    guardian: student.guardian,
    courseName: course?.name.th ?? "",
    avgScorePct,
    attendancePct,
    risk,
  };
}

const INTENT_TH: Record<ParentIntent, string> = {
  progress: "อัปเดตความก้าวหน้าการเรียน",
  absence: "แจ้ง/สอบถามเรื่องการขาดเรียน",
  exam: "แจ้งเตือนและเตรียมตัวสอบ",
  praise: "ชมเชยและให้กำลังใจ",
  custom: "ข้อความตามที่ระบุ",
};

// ── Template fallback (no key needed) ───────────────────────────────────────
function templateMessage(m: Metrics, req: ParentRequest): string {
  const g = `เรียน ${m.guardian}\n\n`;
  const sign = `\n\nด้วยความปรารถนาดี\nโรงเรียนกวดวิชา EduOS`;
  const nick = m.nickname;

  switch (req.intent) {
    case "progress":
      return (
        g +
        `ทางโรงเรียนขออัปเดตความก้าวหน้าของน้อง${nick} ในวิชา${m.courseName} ` +
        `ขณะนี้คะแนนเฉลี่ยอยู่ที่ ${m.avgScorePct}% และเข้าเรียน ${m.attendancePct}% ` +
        (m.risk === "low"
          ? `น้องมีพัฒนาการดี ขอชื่นชมและขอให้รักษามาตรฐานนี้ไว้`
          : `ทางโรงเรียนแนะนำให้น้องทบทวนเพิ่มเติม และจะดูแลอย่างใกล้ชิด`) +
        sign
      );
    case "absence":
      return (
        g +
        `ทางโรงเรียนสังเกตว่าน้อง${nick} เข้าเรียนวิชา${m.courseName} ที่ ${m.attendancePct}% ` +
        `จึงขอสอบถามความเรียบร้อยของน้อง และเรียนแจ้งว่าการมาเรียนสม่ำเสมอจะช่วยให้ผลการเรียนดีขึ้น ` +
        `หากมีข้อจำกัดใด ๆ รบกวนแจ้งทางโรงเรียนเพื่อช่วยดูแลครับ/ค่ะ` +
        sign
      );
    case "exam":
      return (
        g +
        `ใกล้ถึงช่วงสอบแล้ว ทางโรงเรียนขอแจ้งให้น้อง${nick} เตรียมตัวทบทวนวิชา${m.courseName} ` +
        `(คะแนนเฉลี่ยปัจจุบัน ${m.avgScorePct}%) ทางโรงเรียนได้เตรียมข้อสอบเสมือนจริงและติวเสริมให้ ` +
        `ขอความร่วมมือผู้ปกครองช่วยกระตุ้นให้น้องทบทวนที่บ้านด้วยครับ/ค่ะ` +
        sign
      );
    case "praise":
      return (
        g +
        `ทางโรงเรียนขอชื่นชมน้อง${nick} ที่ตั้งใจเรียนวิชา${m.courseName} ` +
        `คะแนนเฉลี่ย ${m.avgScorePct}% และเข้าเรียนสม่ำเสมอ (${m.attendancePct}%) ` +
        `เป็นแบบอย่างที่ดี ขอให้ผู้ปกครองช่วยชมน้องด้วยนะครับ/คะ` +
        sign
      );
    default:
      return (
        g +
        (req.customNote?.trim() || `ทางโรงเรียนขอเรียนแจ้งข่าวสารเกี่ยวกับน้อง${nick}`) +
        `\n\n(ข้อมูลอ้างอิง: คะแนนเฉลี่ย ${m.avgScorePct}% · เข้าเรียน ${m.attendancePct}%)` +
        sign
      );
  }
}

export async function draftParentMessage(req: ParentRequest): Promise<ParentMessage | null> {
  const m = await computeMetrics(req);
  if (!m) return null;

  const base = {
    studentName: m.studentName,
    courseName: m.courseName,
    avgScorePct: m.avgScorePct,
    attendancePct: m.attendancePct,
    risk: m.risk,
    intent: req.intent,
  };

  if (!aiEnabled()) {
    return { source: "template", ...base, message: templateMessage(m, req) };
  }

  const system = `คุณเป็นผู้ช่วยสื่อสารของโรงเรียนกวดวิชา ร่างข้อความถึงผู้ปกครองเป็นภาษาไทย
โทน: สุภาพ อบอุ่น เป็นทางการพอดี ให้เกียรติผู้ปกครอง
กติกา: อ้างอิงข้อมูลจริงที่ให้มาเท่านั้น ห้ามกล่าวเกินจริงหรือสัญญาผลลัพธ์ ขึ้นต้นด้วย "เรียน <ชื่อผู้ปกครอง>" และปิดท้ายด้วยชื่อโรงเรียน ความยาวประมาณ 3-5 ประโยค`;

  const context = `ข้อมูลนักเรียน:
- ชื่อ: ${m.studentName} (ชื่อเล่น ${m.nickname})
- ผู้ปกครอง: ${m.guardian}
- วิชา: ${m.courseName}
- คะแนนเฉลี่ย: ${m.avgScorePct}%
- การมาเรียน: ${m.attendancePct}%
- สถานะความเสี่ยง: ${m.risk}

วัตถุประสงค์ของข้อความ: ${INTENT_TH[req.intent]}${
    req.intent === "custom" && req.customNote ? `\nรายละเอียดเพิ่มเติมจากครู: ${req.customNote}` : ""
  }

กรุณาร่างข้อความถึงผู้ปกครองตามข้อมูลข้างต้น`;

  try {
    const message = await chatWithContext(system, [{ role: "user", content: context }]);
    return { source: "ai", ...base, message };
  } catch {
    return { source: "template", ...base, message: templateMessage(m, req) };
  }
}
