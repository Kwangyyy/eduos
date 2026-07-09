// Accessor layer over the JSON-file db (lib/db.ts). Keeps the exact surface the
// AI tools already use, so nothing downstream changed when persistence landed in
// Iteration 2. Writes go through persist() so they survive a restart.

import { getDb, persist } from "./db";
import type {
  AttendanceRecord,
  Course,
  GeneratedContent,
  ScoreRecord,
  Student,
  User,
} from "./types";

// ── Reads ────────────────────────────────────────────────────────────────────
export const getCourses = (): Course[] => getDb().courses;
export const getCourse = (id: string): Course | undefined => getDb().courses.find((c) => c.id === id);
export const getStudents = (): Student[] => getDb().students;
export const getStudent = (id: string): Student | undefined => getDb().students.find((s) => s.id === id);

export const getStudentsInCourse = (courseId: string): Student[] => {
  const db = getDb();
  const ids = new Set(db.enrollments.filter((e) => e.courseId === courseId).map((e) => e.studentId));
  return db.students.filter((s) => ids.has(s.id));
};

export const getCoursesForStudent = (studentId: string): Course[] => {
  const db = getDb();
  const ids = new Set(db.enrollments.filter((e) => e.studentId === studentId).map((e) => e.courseId));
  return db.courses.filter((c) => ids.has(c.id));
};

export const getScores = (courseId: string, studentId?: string): ScoreRecord[] =>
  getDb().scores.filter((r) => r.courseId === courseId && (!studentId || r.studentId === studentId));

export const getAttendance = (courseId: string, studentId?: string): AttendanceRecord[] =>
  getDb().attendance.filter((r) => r.courseId === courseId && (!studentId || r.studentId === studentId));

export const getGeneratedContent = (): GeneratedContent[] => getDb().generatedContent;

export const findUser = (username: string): User | undefined =>
  getDb().users.find((u) => u.username === username.toLowerCase().trim());

// North Star metric (PRD §15) — mocked for the demo dashboard.
export const getActiveLearningHours = (): number => 428;

// ── Writes (persist to disk) ─────────────────────────────────────────────────
export const saveGeneratedContent = (content: GeneratedContent): void => {
  getDb().generatedContent.unshift(content);
  persist();
};

// Upsert one date's attendance marks for a course (one record per student/date).
export const upsertAttendance = (courseId: string, date: string, marks: Record<string, AttendanceRecord["status"]>): void => {
  const db = getDb();
  for (const [studentId, status] of Object.entries(marks)) {
    const existing = db.attendance.find(
      (r) => r.courseId === courseId && r.studentId === studentId && r.date === date,
    );
    if (existing) existing.status = status;
    else db.attendance.push({ courseId, studentId, date, status });
  }
  persist();
};
