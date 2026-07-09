// AI Learning Insights (PRD Module 24). Turns raw scores + attendance into
// per-student risk flags and parent-friendly summaries, plus a class headline.
// Rule-based math (avg score / attendance) always runs; when a Gemini key is
// present it upgrades the prose (parent summaries + headline) to natural AI text.

import { aiEnabled, generateJson, type GeminiSchema } from "./ai";
import {
  getAttendance,
  getCourse,
  getScores,
  getStudentsInCourse,
} from "./store";
import type { ClassInsight, RiskLevel, StudentInsight } from "./types";

interface Metrics {
  studentId: string;
  studentName: string;
  avgScorePct: number;
  attendancePct: number;
  risk: RiskLevel;
  flags: string[];
}

// Deterministic core — computed identically whether or not AI is enabled.
async function computeMetrics(tenantId: string, courseId: string): Promise<Metrics[]> {
  const students = await getStudentsInCourse(tenantId, courseId);
  return Promise.all(students.map(async (s) => {
    const scores = await getScores(tenantId, courseId, s.id);
    const avgScorePct = scores.length
      ? Math.round(
          (scores.reduce((a, r) => a + r.score / r.max, 0) / scores.length) * 100,
        )
      : 0;

    const att = await getAttendance(tenantId, courseId, s.id);
    const present = att.filter((a) => a.status !== "absent").length;
    const attendancePct = att.length ? Math.round((present / att.length) * 100) : 100;

    const hasScores = scores.length > 0;
    const flags: string[] = [];
    if (hasScores) {
      if (avgScorePct < 50) flags.push(`คะแนนเฉลี่ยต่ำ (${avgScorePct}%)`);
      else if (avgScorePct < 65) flags.push(`คะแนนเฉลี่ยพอใช้ (${avgScorePct}%) ควรเสริม`);
    }
    if (attendancePct < 80) flags.push(`ขาดเรียนบ่อย (มาเรียน ${attendancePct}%)`);

    // Trend: compare last score vs first — flag a clear drop.
    if (scores.length >= 2) {
      const first = scores[0].score / scores[0].max;
      const last = scores[scores.length - 1].score / scores[scores.length - 1].max;
      if (last < first - 0.15) flags.push("คะแนนมีแนวโน้มลดลง");
    }

    // Score-based risk only when assessments exist; attendance still counts.
    let risk: RiskLevel = "low";
    if ((hasScores && avgScorePct < 50) || attendancePct < 70) risk = "high";
    else if ((hasScores && avgScorePct < 65) || attendancePct < 85 || flags.length >= 2) risk = "medium";

    return { studentId: s.id, studentName: s.name, avgScorePct, attendancePct, risk, flags };
  }));
}

function ruleParentSummary(m: Metrics): string {
  if (m.risk === "high") {
    return (
      `${m.studentName} ต้องการการดูแลใกล้ชิด คะแนนเฉลี่ยอยู่ที่ ${m.avgScorePct}% ` +
      `และมาเรียน ${m.attendancePct}% แนะนำให้เข้าเรียนสม่ำเสมอและทบทวนบทเรียนเพิ่มเติมที่บ้าน ` +
      `ทางโรงเรียนจะจัดติวเสริมให้`
    );
  }
  if (m.risk === "medium") {
    return (
      `${m.studentName} มีพัฒนาการพอใช้ คะแนนเฉลี่ย ${m.avgScorePct}% มาเรียน ${m.attendancePct}% ` +
      `หากฝึกทำโจทย์เพิ่มอีกเล็กน้อยจะช่วยให้ผลการเรียนดีขึ้นชัดเจน`
    );
  }
  return (
    `${m.studentName} เรียนได้ดี คะแนนเฉลี่ย ${m.avgScorePct}% และมาเรียนสม่ำเสมอ (${m.attendancePct}%) ` +
    `ขอให้รักษามาตรฐานนี้ไว้และลองทำโจทย์ท้าทายเพิ่มเติม`
  );
}

const SUMMARY_SCHEMA: GeminiSchema = {
  type: "OBJECT",
  properties: {
    headline: { type: "STRING" },
    summaries: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          studentId: { type: "STRING" },
          parentSummary: { type: "STRING" },
        },
        required: ["studentId", "parentSummary"],
      },
    },
  },
  required: ["headline", "summaries"],
};

export async function generateClassInsight(tenantId: string, courseId: string): Promise<ClassInsight> {
  const course = await getCourse(tenantId, courseId);
  const courseName = course ? course.name.th : courseId;
  const metrics = await computeMetrics(tenantId, courseId);
  const atRiskCount = metrics.filter((m) => m.risk !== "low").length;

  const buildStudents = (
    summaryFor: (m: Metrics) => string,
  ): StudentInsight[] =>
    metrics.map((m) => ({
      studentId: m.studentId,
      studentName: m.studentName,
      avgScorePct: m.avgScorePct,
      attendancePct: m.attendancePct,
      risk: m.risk,
      flags: m.flags,
      parentSummary: summaryFor(m),
    }));

  // Rule-based baseline.
  const ruleHeadline =
    `ห้อง${courseName}: มีนักเรียนต้องเฝ้าระวัง ${atRiskCount} คน จากทั้งหมด ${metrics.length} คน`;

  if (!aiEnabled()) {
    return {
      courseId,
      courseName,
      source: "rule",
      headline: ruleHeadline,
      atRiskCount,
      students: buildStudents(ruleParentSummary),
    };
  }

  // AI upgrade: nicer parent prose + class headline. Metrics stay authoritative.
  const prompt = `คุณเป็นครูที่ปรึกษาในโรงเรียนกวดวิชา เขียนสรุปผลการเรียนให้ผู้ปกครองแบบอบอุ่นและสร้างสรรค์
ห้องเรียน: ${courseName}
ข้อมูลนักเรียน (JSON):
${JSON.stringify(
    metrics.map((m) => ({
      studentId: m.studentId,
      name: m.studentName,
      avgScorePct: m.avgScorePct,
      attendancePct: m.attendancePct,
      risk: m.risk,
      flags: m.flags,
    })),
    null,
    2,
  )}

สำหรับแต่ละนักเรียน เขียน parentSummary เป็นภาษาไทย 2-3 ประโยค:
- อ้างอิงตัวเลขจริง (คะแนนเฉลี่ย, การมาเรียน)
- บอกจุดแข็งและสิ่งที่ควรพัฒนาอย่างให้กำลังใจ
- ให้คำแนะนำที่นำไปทำได้จริง
และเขียน headline สรุปภาพรวมของห้องเป็นภาษาไทย 1 ประโยค`;

  try {
    const raw = await generateJson<{
      headline: string;
      summaries: { studentId: string; parentSummary: string }[];
    }>(prompt, SUMMARY_SCHEMA);

    const byId = new Map(raw.summaries?.map((s) => [s.studentId, s.parentSummary]) ?? []);
    return {
      courseId,
      courseName,
      source: "ai",
      headline: raw.headline || ruleHeadline,
      atRiskCount,
      students: buildStudents((m) => byId.get(m.studentId) || ruleParentSummary(m)),
    };
  } catch {
    return {
      courseId,
      courseName,
      source: "rule",
      headline: ruleHeadline,
      atRiskCount,
      students: buildStudents(ruleParentSummary),
    };
  }
}
