// Accessor layer over the JSON-file db (lib/db.ts). Every read/write is scoped by
// tenantId (Iteration 3 multi-tenant) so one school can never see another's data.
// findUser stays global (login resolves the user's tenant from here).

import { getDb, persist } from "./db";
import type {
  AttendanceRecord,
  Course,
  GeneratedContent,
  ScoreRecord,
  Student,
  Tenant,
  User,
} from "./types";

// ── Tenants ──────────────────────────────────────────────────────────────────
export const getTenants = (): Tenant[] => getDb().tenants;
export const getTenant = (id: string): Tenant | undefined => getDb().tenants.find((t) => t.id === id);

// ── Reads (tenant-scoped) ────────────────────────────────────────────────────
export const getCourses = (tenantId: string): Course[] =>
  getDb().courses.filter((c) => c.tenantId === tenantId);

export const getCourse = (tenantId: string, id: string): Course | undefined =>
  getDb().courses.find((c) => c.tenantId === tenantId && c.id === id);

export const getStudents = (tenantId: string): Student[] =>
  getDb().students.filter((s) => s.tenantId === tenantId);

export const getStudent = (tenantId: string, id: string): Student | undefined =>
  getDb().students.find((s) => s.tenantId === tenantId && s.id === id);

export const getStudentsInCourse = (tenantId: string, courseId: string): Student[] => {
  const db = getDb();
  const ids = new Set(
    db.enrollments.filter((e) => e.tenantId === tenantId && e.courseId === courseId).map((e) => e.studentId),
  );
  return db.students.filter((s) => s.tenantId === tenantId && ids.has(s.id));
};

export const getCoursesForStudent = (tenantId: string, studentId: string): Course[] => {
  const db = getDb();
  const ids = new Set(
    db.enrollments.filter((e) => e.tenantId === tenantId && e.studentId === studentId).map((e) => e.courseId),
  );
  return db.courses.filter((c) => c.tenantId === tenantId && ids.has(c.id));
};

export const getScores = (tenantId: string, courseId: string, studentId?: string): ScoreRecord[] =>
  getDb().scores.filter(
    (r) => r.tenantId === tenantId && r.courseId === courseId && (!studentId || r.studentId === studentId),
  );

export const getAttendance = (tenantId: string, courseId: string, studentId?: string): AttendanceRecord[] =>
  getDb().attendance.filter(
    (r) => r.tenantId === tenantId && r.courseId === courseId && (!studentId || r.studentId === studentId),
  );

export const getGeneratedContent = (tenantId: string): GeneratedContent[] =>
  getDb().generatedContent.filter((g) => g.tenantId === tenantId);

// Global (login): resolves which tenant a username belongs to.
export const findUser = (username: string): User | undefined =>
  getDb().users.find((u) => u.username === username.toLowerCase().trim());

// North Star metric (PRD §15) — mock scaled by the tenant's roster size.
export const getActiveLearningHours = (tenantId: string): number =>
  getStudents(tenantId).length * 53;

// ── Writes (persist to disk) ─────────────────────────────────────────────────
export const saveGeneratedContent = (tenantId: string, content: GeneratedContent): void => {
  getDb().generatedContent.unshift({ ...content, tenantId });
  persist();
};

// Upsert one date's attendance marks for a course (one record per student/date).
export const upsertAttendance = (
  tenantId: string,
  courseId: string,
  date: string,
  marks: Record<string, AttendanceRecord["status"]>,
): void => {
  const db = getDb();
  for (const [studentId, status] of Object.entries(marks)) {
    const existing = db.attendance.find(
      (r) => r.tenantId === tenantId && r.courseId === courseId && r.studentId === studentId && r.date === date,
    );
    if (existing) existing.status = status;
    else db.attendance.push({ tenantId, courseId, studentId, date, status });
  }
  persist();
};
