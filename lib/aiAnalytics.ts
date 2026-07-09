// AI Analytics — school-wide executive report (PRD Module 24 / §12 "Executive
// reporting"). Aggregates every course's scores + attendance into director-level
// KPIs, a narrative and action recommendations. The numbers are always computed
// deterministically; a Gemini key only upgrades the prose. Rule-based fallback
// keeps it zero-cost.

import { aiEnabled, generateJson, type GeminiSchema } from "./ai";
import {
  getAttendance,
  getCourses,
  getScores,
  getStudentsInCourse,
} from "./store";
import type { CourseBreakdown, SchoolAnalytics } from "./types";

// Deterministic aggregation across all of the tenant's courses.
async function aggregate(tenantId: string): Promise<{
  courses: CourseBreakdown[];
  totalStudents: number;
  avgScorePct: number;
  avgAttendancePct: number;
  atRiskCount: number;
}> {
  const courses: CourseBreakdown[] = [];
  const studentIds = new Set<string>();
  let scoreSum = 0;
  let scoreN = 0;
  let attSum = 0;
  let attN = 0;
  let totalAtRisk = 0;

  for (const course of await getCourses(tenantId)) {
    const students = await getStudentsInCourse(tenantId, course.id);
    let cScoreSum = 0;
    let cScoreN = 0;
    let cAttPresent = 0;
    let cAttTotal = 0;
    let cAtRisk = 0;

    for (const s of students) {
      studentIds.add(s.id);
      const scores = await getScores(tenantId, course.id, s.id);
      const att = await getAttendance(tenantId, course.id, s.id);
      const present = att.filter((a) => a.status !== "absent").length;
      const attPct = att.length ? present / att.length : 1;

      cAttPresent += present;
      cAttTotal += att.length;

      // No assessment data → don't average or flag on missing scores.
      if (scores.length === 0) continue;

      const avg = scores.reduce((a, r) => a + r.score / r.max, 0) / scores.length;
      cScoreSum += avg;
      cScoreN += 1;

      // Same risk rule as AI Insights: low score or low attendance.
      if (avg * 100 < 50 || attPct * 100 < 70) cAtRisk += 1;
      else if (avg * 100 < 65 || attPct * 100 < 85) cAtRisk += 1;
    }

    const avgScorePct = cScoreN ? Math.round((cScoreSum / cScoreN) * 100) : 0;
    const attendancePct = cAttTotal ? Math.round((cAttPresent / cAttTotal) * 100) : 100;

    courses.push({
      courseId: course.id,
      courseName: course.name.th,
      studentCount: students.length,
      avgScorePct,
      attendancePct,
      atRiskCount: cAtRisk,
    });

    scoreSum += cScoreSum;
    scoreN += cScoreN;
    attSum += cAttPresent;
    attN += cAttTotal;
    totalAtRisk += cAtRisk;
  }

  return {
    courses,
    totalStudents: studentIds.size,
    avgScorePct: scoreN ? Math.round((scoreSum / scoreN) * 100) : 0,
    avgAttendancePct: attN ? Math.round((attSum / attN) * 100) : 100,
    atRiskCount: totalAtRisk,
  };
}

function ruleNarrative(a: Awaited<ReturnType<typeof aggregate>>): { headline: string; narrative: string; recommendations: string[] } {
  const weakest = [...a.courses].sort((x, y) => x.avgScorePct - y.avgScorePct)[0];
  const strongest = [...a.courses].sort((x, y) => y.avgScorePct - x.avgScorePct)[0];

  const headline =
    `ภาพรวมโรงเรียน: นักเรียน ${a.totalStudents} คน คะแนนเฉลี่ย ${a.avgScorePct}% ` +
    `ต้องเฝ้าระวัง ${a.atRiskCount} คน`;

  const narrative =
    `ขณะนี้มีนักเรียนทั้งหมด ${a.totalStudents} คน ใน ${a.courses.length} คอร์ส ` +
    `คะแนนเฉลี่ยรวมอยู่ที่ ${a.avgScorePct}% และอัตราการมาเรียน ${a.avgAttendancePct}% ` +
    `${strongest ? `คอร์สที่ทำผลงานดีที่สุดคือ ${strongest.courseName} (${strongest.avgScorePct}%) ` : ""}` +
    `${weakest && weakest !== strongest ? `ส่วนคอร์สที่ควรให้ความสำคัญเป็นพิเศษคือ ${weakest.courseName} (${weakest.avgScorePct}%) ` : ""}` +
    `มีนักเรียนที่ต้องเฝ้าระวังรวม ${a.atRiskCount} คน ควรวางแผนติวเสริมและติดตามใกล้ชิด`;

  const recommendations: string[] = [];
  if (a.atRiskCount > 0)
    recommendations.push(`จัดคาบติวเสริมสำหรับนักเรียนกลุ่มเสี่ยง ${a.atRiskCount} คน และแจ้งผู้ปกครองให้รับทราบ`);
  if (a.avgAttendancePct < 90)
    recommendations.push(`อัตรามาเรียน ${a.avgAttendancePct}% ยังพัฒนาได้ — พิจารณาระบบเตือน/ติดตามการเข้าเรียน`);
  if (weakest && weakest.avgScorePct < 65)
    recommendations.push(`ทบทวนวิธีการสอนหรือสื่อของคอร์ส ${weakest.courseName} ที่คะแนนเฉลี่ยยังต่ำ`);
  recommendations.push("ใช้เครื่องมือ AI Content สร้างแบบฝึกหัดเพิ่มให้กลุ่มที่ต้องเสริม และ AI Marketing เปิดรับสมัครรอบใหม่");

  return { headline, narrative, recommendations };
}

const SCHEMA: GeminiSchema = {
  type: "OBJECT",
  properties: {
    headline: { type: "STRING" },
    narrative: { type: "STRING" },
    recommendations: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["headline", "narrative", "recommendations"],
};

export async function generateSchoolAnalytics(tenantId: string): Promise<SchoolAnalytics> {
  const a = await aggregate(tenantId);
  const base = {
    totalStudents: a.totalStudents,
    totalCourses: a.courses.length,
    avgScorePct: a.avgScorePct,
    avgAttendancePct: a.avgAttendancePct,
    atRiskCount: a.atRiskCount,
    courses: a.courses,
  };

  if (!aiEnabled()) {
    return { source: "rule", ...ruleNarrative(a), ...base };
  }

  const prompt = `คุณเป็นที่ปรึกษาผู้บริหารของโรงเรียนกวดวิชา เขียนสรุปรายงานผู้บริหารจากข้อมูลจริงด้านล่าง
ข้อมูลรวม (JSON):
${JSON.stringify(base, null, 2)}

เขียนเป็นภาษาไทย:
- headline: พาดหัวสรุปภาพรวมโรงเรียน 1 ประโยค อ้างอิงตัวเลขจริง
- narrative: ย่อหน้าสรุปผู้บริหาร 3-4 ประโยค วิเคราะห์จุดแข็ง จุดที่ต้องพัฒนา และเปรียบเทียบระหว่างคอร์ส
- recommendations: ข้อเสนอแนะเชิงปฏิบัติ 3-4 ข้อ ที่เจ้าของโรงเรียนนำไปทำได้จริง (เช่น การติว การตลาด การติดตามผล)

กติกา: อิงตัวเลขจริงเท่านั้น ไม่กล่าวเกินจริง เน้นสิ่งที่ลงมือทำได้`;

  try {
    const raw = await generateJson<{ headline: string; narrative: string; recommendations: string[] }>(
      prompt,
      SCHEMA,
    );
    return {
      source: "ai",
      headline: raw.headline || ruleNarrative(a).headline,
      narrative: raw.narrative || ruleNarrative(a).narrative,
      recommendations: raw.recommendations?.length ? raw.recommendations : ruleNarrative(a).recommendations,
      ...base,
    };
  } catch {
    return { source: "rule", ...ruleNarrative(a), ...base };
  }
}
