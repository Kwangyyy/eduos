// Accessor layer over the async data backend (lib/db.ts). Every read/write is
// scoped by tenantId (multi-tenant) and async (so the file and Postgres backends
// share one interface). findUser stays global (login resolves the tenant here).

import { addGeneratedContent, getDb, upsertAttendance as dbUpsertAttendance } from "./db";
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
export const getTenants = async (): Promise<Tenant[]> => (await getDb()).tenants;
export const getTenant = async (id: string): Promise<Tenant | undefined> =>
  (await getDb()).tenants.find((t) => t.id === id);

// ── Reads (tenant-scoped) ────────────────────────────────────────────────────
export const getCourses = async (tenantId: string): Promise<Course[]> =>
  (await getDb()).courses.filter((c) => c.tenantId === tenantId);

export const getCourse = async (tenantId: string, id: string): Promise<Course | undefined> =>
  (await getDb()).courses.find((c) => c.tenantId === tenantId && c.id === id);

export const getStudents = async (tenantId: string): Promise<Student[]> =>
  (await getDb()).students.filter((s) => s.tenantId === tenantId);

export const getStudent = async (tenantId: string, id: string): Promise<Student | undefined> =>
  (await getDb()).students.find((s) => s.tenantId === tenantId && s.id === id);

export const getStudentsInCourse = async (tenantId: string, courseId: string): Promise<Student[]> => {
  const db = await getDb();
  const ids = new Set(
    db.enrollments.filter((e) => e.tenantId === tenantId && e.courseId === courseId).map((e) => e.studentId),
  );
  return db.students.filter((s) => s.tenantId === tenantId && ids.has(s.id));
};

export const getCoursesForStudent = async (tenantId: string, studentId: string): Promise<Course[]> => {
  const db = await getDb();
  const ids = new Set(
    db.enrollments.filter((e) => e.tenantId === tenantId && e.studentId === studentId).map((e) => e.courseId),
  );
  return db.courses.filter((c) => c.tenantId === tenantId && ids.has(c.id));
};

export const getScores = async (tenantId: string, courseId: string, studentId?: string): Promise<ScoreRecord[]> =>
  (await getDb()).scores.filter(
    (r) => r.tenantId === tenantId && r.courseId === courseId && (!studentId || r.studentId === studentId),
  );

export const getAttendance = async (tenantId: string, courseId: string, studentId?: string): Promise<AttendanceRecord[]> =>
  (await getDb()).attendance.filter(
    (r) => r.tenantId === tenantId && r.courseId === courseId && (!studentId || r.studentId === studentId),
  );

export const getGeneratedContent = async (tenantId: string): Promise<GeneratedContent[]> =>
  (await getDb()).generatedContent.filter((g) => g.tenantId === tenantId);

// Global (login): resolves which tenant a username belongs to.
export const findUser = async (username: string): Promise<User | undefined> =>
  (await getDb()).users.find((u) => u.username === username.toLowerCase().trim());

// North Star metric (PRD §15) — mock scaled by the tenant's roster size.
export const getActiveLearningHours = async (tenantId: string): Promise<number> =>
  (await getStudents(tenantId)).length * 53;

// ── Writes ───────────────────────────────────────────────────────────────────
export const saveGeneratedContent = async (tenantId: string, content: GeneratedContent): Promise<void> => {
  await addGeneratedContent({ ...content, tenantId });
};

export const upsertAttendance = async (
  tenantId: string,
  courseId: string,
  date: string,
  marks: Record<string, AttendanceRecord["status"]>,
): Promise<void> => {
  const records: AttendanceRecord[] = Object.entries(marks).map(([studentId, status]) => ({
    tenantId,
    courseId,
    studentId,
    date,
    status,
  }));
  await dbUpsertAttendance(records);
};
