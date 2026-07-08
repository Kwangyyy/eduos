// In-memory seed store for EduOS Iteration 1. Mirrors the AI Profit Lab
// `*Store.ts` pattern: a module-level singleton, no external DB required so the
// app runs at zero cost with `npm run dev`. The getter/saver surface is kept
// intentionally narrow so it can be swapped for @vercel/postgres later (PRD §14)
// without touching callers.

import type {
  AttendanceRecord,
  Course,
  Enrollment,
  GeneratedContent,
  ScoreRecord,
  Student,
} from "./types";

// ── Seed: courses ───────────────────────────────────────────────────────────
const courses: Course[] = [
  {
    id: "c-math-m3",
    name: { th: "คณิตศาสตร์ ม.3", en: "Mathematics M.3" },
    subject: "math",
    level: "ม.3",
    teacher: "ครูพี่นัท",
  },
  {
    id: "c-eng-m3",
    name: { th: "ภาษาอังกฤษ ม.3", en: "English M.3" },
    subject: "english",
    level: "ม.3",
    teacher: "ครูพี่มิ้นท์",
  },
];

// ── Seed: students ──────────────────────────────────────────────────────────
const students: Student[] = [
  { id: "s1", name: "ธนกร วงศ์ทอง", nickname: "กร", level: "ม.3", guardian: "คุณสมชาย วงศ์ทอง" },
  { id: "s2", name: "ปิยะดา ศรีสุข", nickname: "ปิ่น", level: "ม.3", guardian: "คุณมาลี ศรีสุข" },
  { id: "s3", name: "ณัฐพล ใจดี", nickname: "นัท", level: "ม.3", guardian: "คุณวิชัย ใจดี" },
  { id: "s4", name: "อรวรรณ พันธุ์ดี", nickname: "แอน", level: "ม.3", guardian: "คุณสุดา พันธุ์ดี" },
  { id: "s5", name: "กิตติศักดิ์ มั่นคง", nickname: "ก้อง", level: "ม.3", guardian: "คุณประยุทธ มั่นคง" },
  { id: "s6", name: "สุพรรณี รักเรียน", nickname: "ฝน", level: "ม.3", guardian: "คุณนิภา รักเรียน" },
  { id: "s7", name: "ภูริช เจริญพร", nickname: "ภู", level: "ม.3", guardian: "คุณอนันต์ เจริญพร" },
  { id: "s8", name: "ชนิกานต์ สุขใจ", nickname: "ครีม", level: "ม.3", guardian: "คุณพรทิพย์ สุขใจ" },
];

// ── Seed: enrollments (everyone in math; a few in english) ──────────────────
const enrollments: Enrollment[] = [
  ...students.map((s) => ({ studentId: s.id, courseId: "c-math-m3" })),
  { studentId: "s1", courseId: "c-eng-m3" },
  { studentId: "s2", courseId: "c-eng-m3" },
  { studentId: "s4", courseId: "c-eng-m3" },
  { studentId: "s6", courseId: "c-eng-m3" },
];

// ── Seed: scores for the math class (out of 20) ─────────────────────────────
// Deliberately spread so Insights surfaces clear low/medium/high risk students.
const rawMathScores: Record<string, number[]> = {
  s1: [18, 17, 19], // strong
  s2: [15, 16, 14], // solid
  s3: [9, 8, 11],   // struggling
  s4: [13, 12, 15], // ok
  s5: [6, 7, 5],    // at risk
  s6: [16, 18, 17], // strong
  s7: [11, 10, 12], // borderline
  s8: [14, 13, 13], // ok
};

// Scores for the English class (out of 20) — only the enrolled students.
const rawEngScores: Record<string, number[]> = {
  s1: [16, 17, 15], // strong
  s2: [12, 13, 11], // borderline
  s4: [18, 17, 19], // strong
  s6: [10, 9, 11],  // struggling
};

const scores: ScoreRecord[] = [];
const pushScores = (courseId: string, raw: Record<string, number[]>) => {
  for (const [studentId, arr] of Object.entries(raw)) {
    arr.forEach((score, i) => {
      scores.push({
        studentId,
        courseId,
        assessment: `Quiz ${i + 1}`,
        score,
        max: 20,
        date: `2026-06-${String(9 + i * 7).padStart(2, "0")}`,
      });
    });
  }
};
pushScores("c-math-m3", rawMathScores);
pushScores("c-eng-m3", rawEngScores);

// ── Seed: attendance across 10 sessions per enrolled student ────────────────
const absencesByCourse: Record<string, Record<string, number>> = {
  "c-math-m3": { s1: 0, s2: 1, s3: 3, s4: 1, s5: 5, s6: 0, s7: 2, s8: 1 },
  "c-eng-m3": { s1: 1, s2: 2, s4: 0, s6: 3 },
};
const attendance: AttendanceRecord[] = [];
for (const [courseId, absences] of Object.entries(absencesByCourse)) {
  for (const studentId of Object.keys(absences)) {
    const absent = absences[studentId] ?? 0;
    for (let session = 0; session < 10; session++) {
      attendance.push({
        studentId,
        courseId,
        date: `2026-06-${String(2 + session * 2).padStart(2, "0")}`,
        status: session < absent ? "absent" : session === absent ? "late" : "present",
      });
    }
  }
}

// ── Generated content (grows at runtime via the AI Content tool) ────────────
const generatedContent: GeneratedContent[] = [];

// ── Public accessors ────────────────────────────────────────────────────────
export const getCourses = (): Course[] => courses;
export const getCourse = (id: string): Course | undefined => courses.find((c) => c.id === id);
export const getStudents = (): Student[] => students;
export const getStudent = (id: string): Student | undefined => students.find((s) => s.id === id);

export const getStudentsInCourse = (courseId: string): Student[] => {
  const ids = new Set(enrollments.filter((e) => e.courseId === courseId).map((e) => e.studentId));
  return students.filter((s) => ids.has(s.id));
};

export const getCoursesForStudent = (studentId: string): Course[] => {
  const ids = new Set(enrollments.filter((e) => e.studentId === studentId).map((e) => e.courseId));
  return courses.filter((c) => ids.has(c.id));
};

export const getScores = (courseId: string, studentId?: string): ScoreRecord[] =>
  scores.filter((r) => r.courseId === courseId && (!studentId || r.studentId === studentId));

export const getAttendance = (courseId: string, studentId?: string): AttendanceRecord[] =>
  attendance.filter((r) => r.courseId === courseId && (!studentId || r.studentId === studentId));

export const saveGeneratedContent = (content: GeneratedContent): void => {
  generatedContent.unshift(content);
};
export const getGeneratedContent = (): GeneratedContent[] => generatedContent;

// North Star metric (PRD §15) — mocked for the demo dashboard.
export const getActiveLearningHours = (): number => 428;
