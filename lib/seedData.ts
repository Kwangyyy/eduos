// Shared seed data — used by BOTH the local file backend (lib/db.ts) and the
// Postgres seed script (scripts/seedPostgres.mjs), so the two schools/users are
// defined in exactly one place.

import { randomBytes, scryptSync } from "node:crypto";
import type {
  AttendanceRecord,
  BrandPalette,
  Course,
  Enrollment,
  Role,
  ScoreRecord,
  Student,
  Tenant,
  User,
} from "./types";
import type { DbDoc } from "./db";

export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = randomBytes(16).toString("hex");
  return { salt, hash: scryptSync(password, salt, 64).toString("hex") };
}
function seedUser(username: string, name: string, role: Role, tenantId: string, password: string): User {
  return { username, name, role, tenantId, ...hashPassword(password) };
}

const BLUE: BrandPalette = { "50": "238 246 255", "100": "217 234 255", "300": "142 193 255", "600": "30 94 235", "700": "24 73 208", "800": "26 62 168" };
const EMERALD: BrandPalette = { "50": "236 253 245", "100": "209 250 229", "300": "110 231 183", "600": "5 150 105", "700": "4 120 87", "800": "6 95 70" };

export function buildSeed(): DbDoc {
  const tenants: Tenant[] = [
    { id: "t1", slug: "bankit", name: "บ้านคณิต Tutor", brand: BLUE },
    { id: "t2", slug: "bright", name: "Bright English Academy", brand: EMERALD },
  ];

  const courses: Course[] = [
    { id: "c-math-m3", tenantId: "t1", name: { th: "คณิตศาสตร์ ม.3", en: "Mathematics M.3" }, subject: "math", level: "ม.3", teacher: "ครูพี่นัท" },
    { id: "c-eng-m3", tenantId: "t1", name: { th: "ภาษาอังกฤษ ม.3", en: "English M.3" }, subject: "english", level: "ม.3", teacher: "ครูพี่มิ้นท์" },
    { id: "t2-conv", tenantId: "t2", name: { th: "สนทนาอังกฤษ ม.4", en: "English Conversation M.4" }, subject: "english", level: "ม.4", teacher: "Teacher Jane" },
  ];

  const students: Student[] = [
    { id: "s1", tenantId: "t1", name: "ธนกร วงศ์ทอง", nickname: "กร", level: "ม.3", guardian: "คุณสมชาย วงศ์ทอง" },
    { id: "s2", tenantId: "t1", name: "ปิยะดา ศรีสุข", nickname: "ปิ่น", level: "ม.3", guardian: "คุณมาลี ศรีสุข" },
    { id: "s3", tenantId: "t1", name: "ณัฐพล ใจดี", nickname: "นัท", level: "ม.3", guardian: "คุณวิชัย ใจดี" },
    { id: "s4", tenantId: "t1", name: "อรวรรณ พันธุ์ดี", nickname: "แอน", level: "ม.3", guardian: "คุณสุดา พันธุ์ดี" },
    { id: "s5", tenantId: "t1", name: "กิตติศักดิ์ มั่นคง", nickname: "ก้อง", level: "ม.3", guardian: "คุณประยุทธ มั่นคง" },
    { id: "s6", tenantId: "t1", name: "สุพรรณี รักเรียน", nickname: "ฝน", level: "ม.3", guardian: "คุณนิภา รักเรียน" },
    { id: "s7", tenantId: "t1", name: "ภูริช เจริญพร", nickname: "ภู", level: "ม.3", guardian: "คุณอนันต์ เจริญพร" },
    { id: "s8", tenantId: "t1", name: "ชนิกานต์ สุขใจ", nickname: "ครีม", level: "ม.3", guardian: "คุณพรทิพย์ สุขใจ" },
    { id: "b1", tenantId: "t2", name: "Somchai P.", nickname: "Chai", level: "ม.4", guardian: "Mr. Prasert" },
    { id: "b2", tenantId: "t2", name: "Kanya S.", nickname: "Kan", level: "ม.4", guardian: "Mrs. Suda" },
    { id: "b3", tenantId: "t2", name: "Warisa T.", nickname: "Ploy", level: "ม.4", guardian: "Mr. Thawee" },
    { id: "b4", tenantId: "t2", name: "Nattapong R.", nickname: "Boat", level: "ม.4", guardian: "Mrs. Rung" },
  ];

  const enrollments: Enrollment[] = [
    ...students.filter((s) => s.tenantId === "t1").map((s) => ({ tenantId: "t1", studentId: s.id, courseId: "c-math-m3" })),
    ...["s1", "s2", "s4", "s6"].map((id) => ({ tenantId: "t1", studentId: id, courseId: "c-eng-m3" })),
    ...["b1", "b2", "b3", "b4"].map((id) => ({ tenantId: "t2", studentId: id, courseId: "t2-conv" })),
  ];

  const rawScores: Record<string, Record<string, number[]>> = {
    "c-math-m3": { s1: [18, 17, 19], s2: [15, 16, 14], s3: [9, 8, 11], s4: [13, 12, 15], s5: [6, 7, 5], s6: [16, 18, 17], s7: [11, 10, 12], s8: [14, 13, 13] },
    "c-eng-m3": { s1: [16, 17, 15], s2: [12, 13, 11], s4: [18, 17, 19], s6: [10, 9, 11] },
    "t2-conv": { b1: [17, 18, 16], b2: [11, 10, 12], b3: [19, 18, 20], b4: [8, 9, 7] },
  };
  const courseTenant = new Map(courses.map((c) => [c.id, c.tenantId]));
  const scores: ScoreRecord[] = [];
  for (const [courseId, raw] of Object.entries(rawScores)) {
    const tenantId = courseTenant.get(courseId)!;
    for (const [studentId, arr] of Object.entries(raw)) {
      arr.forEach((score, i) => {
        scores.push({ tenantId, studentId, courseId, assessment: `Quiz ${i + 1}`, score, max: 20, date: `2026-06-${String(9 + i * 7).padStart(2, "0")}` });
      });
    }
  }

  const absencesByCourse: Record<string, Record<string, number>> = {
    "c-math-m3": { s1: 0, s2: 1, s3: 3, s4: 1, s5: 5, s6: 0, s7: 2, s8: 1 },
    "c-eng-m3": { s1: 1, s2: 2, s4: 0, s6: 3 },
    "t2-conv": { b1: 0, b2: 2, b3: 0, b4: 4 },
  };
  const attendance: AttendanceRecord[] = [];
  for (const [courseId, absences] of Object.entries(absencesByCourse)) {
    const tenantId = courseTenant.get(courseId)!;
    for (const studentId of Object.keys(absences)) {
      const absent = absences[studentId] ?? 0;
      for (let session = 0; session < 10; session++) {
        attendance.push({ tenantId, studentId, courseId, date: `2026-06-${String(2 + session * 2).padStart(2, "0")}`, status: session < absent ? "absent" : session === absent ? "late" : "present" });
      }
    }
  }

  const users: User[] = [
    seedUser("owner", "เจ้าของ (บ้านคณิต)", "owner", "t1", "owner123"),
    seedUser("teacher", "ครูพี่นัท", "teacher", "t1", "teacher123"),
    seedUser("student", "ธนกร (นักเรียน)", "student", "t1", "student123"),
    seedUser("owner2", "Owner (Bright English)", "owner", "t2", "owner123"),
  ];

  return { tenants, courses, students, enrollments, scores, attendance, generatedContent: [], users };
}
