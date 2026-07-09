// JSON-file persistence for EduOS (Iteration 2). Single source of truth for all
// collections. Server-only (node:fs). On first run it seeds data/eduos.json from
// the built-in seed below; thereafter it reads/writes that file so data survives
// restarts. The accessor surface in lib/store.ts sits on top of this, so the AI
// tools never touch the file directly. Swap-ready for @vercel/postgres later.

import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type {
  AttendanceRecord,
  Course,
  Enrollment,
  GeneratedContent,
  Role,
  ScoreRecord,
  Student,
  User,
} from "./types";

export interface DbDoc {
  courses: Course[];
  students: Student[];
  enrollments: Enrollment[];
  scores: ScoreRecord[];
  attendance: AttendanceRecord[];
  generatedContent: GeneratedContent[];
  users: User[];
}

const DB_PATH = join(process.cwd(), "data", "eduos.json");

function hashPassword(password: string): { salt: string; hash: string } {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

function seedUser(username: string, name: string, role: Role, password: string): User {
  return { username, name, role, ...hashPassword(password) };
}

// ── Built-in seed (used only when data/eduos.json does not yet exist) ────────
function seed(): DbDoc {
  const courses: Course[] = [
    { id: "c-math-m3", name: { th: "คณิตศาสตร์ ม.3", en: "Mathematics M.3" }, subject: "math", level: "ม.3", teacher: "ครูพี่นัท" },
    { id: "c-eng-m3", name: { th: "ภาษาอังกฤษ ม.3", en: "English M.3" }, subject: "english", level: "ม.3", teacher: "ครูพี่มิ้นท์" },
  ];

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

  const enrollments: Enrollment[] = [
    ...students.map((s) => ({ studentId: s.id, courseId: "c-math-m3" })),
    { studentId: "s1", courseId: "c-eng-m3" },
    { studentId: "s2", courseId: "c-eng-m3" },
    { studentId: "s4", courseId: "c-eng-m3" },
    { studentId: "s6", courseId: "c-eng-m3" },
  ];

  const rawScores: Record<string, Record<string, number[]>> = {
    "c-math-m3": {
      s1: [18, 17, 19], s2: [15, 16, 14], s3: [9, 8, 11], s4: [13, 12, 15],
      s5: [6, 7, 5], s6: [16, 18, 17], s7: [11, 10, 12], s8: [14, 13, 13],
    },
    "c-eng-m3": { s1: [16, 17, 15], s2: [12, 13, 11], s4: [18, 17, 19], s6: [10, 9, 11] },
  };
  const scores: ScoreRecord[] = [];
  for (const [courseId, raw] of Object.entries(rawScores)) {
    for (const [studentId, arr] of Object.entries(raw)) {
      arr.forEach((score, i) => {
        scores.push({ studentId, courseId, assessment: `Quiz ${i + 1}`, score, max: 20, date: `2026-06-${String(9 + i * 7).padStart(2, "0")}` });
      });
    }
  }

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

  const users: User[] = [
    seedUser("owner", "เจ้าของโรงเรียน", "owner", "owner123"),
    seedUser("teacher", "ครูพี่นัท", "teacher", "teacher123"),
    seedUser("student", "ธนกร (นักเรียน)", "student", "student123"),
  ];

  return { courses, students, enrollments, scores, attendance, generatedContent: [], users };
}

// Module-level cache. In dev, module reloads re-read from disk, so data persists.
let cache: DbDoc | null = null;

export function getDb(): DbDoc {
  if (cache) return cache;
  if (existsSync(DB_PATH)) {
    try {
      cache = JSON.parse(readFileSync(DB_PATH, "utf8")) as DbDoc;
      return cache;
    } catch {
      // corrupt file — fall through to reseed
    }
  }
  cache = seed();
  persist();
  return cache;
}

export function persist(): void {
  if (!cache) return;
  mkdirSync(dirname(DB_PATH), { recursive: true });
  writeFileSync(DB_PATH, JSON.stringify(cache, null, 2), "utf8");
}
