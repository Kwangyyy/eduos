// Data layer with TWO interchangeable backends behind one async interface:
//   • no POSTGRES_URL  → local JSON file (data/eduos.json) — zero-cost dev.
//   • POSTGRES_URL set → Postgres (Neon / Vercel) — durable, works on Vercel.
// Callers (lib/store.ts) only see getDb()/addGeneratedContent()/upsertAttendance();
// the AI tools never know which backend is live. This is the deploy swap point.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type {
  AttendanceRecord,
  Course,
  Enrollment,
  GeneratedContent,
  ScoreRecord,
  Student,
  Tenant,
  User,
} from "./types";
import { buildSeed } from "./seedData";

export interface DbDoc {
  tenants: Tenant[];
  courses: Course[];
  students: Student[];
  enrollments: Enrollment[];
  scores: ScoreRecord[];
  attendance: AttendanceRecord[];
  generatedContent: GeneratedContent[];
  users: User[];
}

const usePg = !!process.env.POSTGRES_URL;

// Bump when the file seed shape changes so an old data file is replaced.
const SEED_VERSION = 3;
const DB_PATH = join(process.cwd(), "data", "eduos.json");
const VERSION_PATH = join(process.cwd(), "data", ".seed-version");

let cache: DbDoc | null = null;

// ── File backend ─────────────────────────────────────────────────────────────
function seedVersionOk(): boolean {
  try {
    return existsSync(VERSION_PATH) && readFileSync(VERSION_PATH, "utf8").trim() === String(SEED_VERSION);
  } catch {
    return false;
  }
}
function loadFromFile(): DbDoc {
  if (existsSync(DB_PATH) && seedVersionOk()) {
    try {
      return JSON.parse(readFileSync(DB_PATH, "utf8")) as DbDoc;
    } catch {
      /* corrupt — reseed */
    }
  }
  const doc = buildSeed();
  writeFile(doc);
  return doc;
}
function writeFile(doc: DbDoc): void {
  try {
    mkdirSync(dirname(DB_PATH), { recursive: true });
    writeFileSync(DB_PATH, JSON.stringify(doc, null, 2), "utf8");
    writeFileSync(VERSION_PATH, String(SEED_VERSION), "utf8");
  } catch {
    // Read-only FS (e.g. accidentally running file mode on Vercel) — keep serving
    // from the in-memory cache instead of crashing.
  }
}

// ── Postgres backend ─────────────────────────────────────────────────────────
type Sql = typeof import("@vercel/postgres")["sql"];

// Create tables if missing and seed the two demo schools if empty — so a fresh
// Neon/Vercel database self-provisions on the first request (no manual SQL).
async function ensureSchemaAndSeed(sql: Sql): Promise<void> {
  await sql`create table if not exists tenants (id text primary key, slug text, name text, brand jsonb)`;
  await sql`create table if not exists users (username text primary key, name text, role text, tenant_id text, salt text, hash text)`;
  await sql`create table if not exists courses (id text primary key, tenant_id text, name jsonb, subject text, level text, teacher text)`;
  await sql`create table if not exists students (id text primary key, tenant_id text, name text, nickname text, level text, guardian text)`;
  await sql`create table if not exists enrollments (tenant_id text, student_id text, course_id text)`;
  await sql`create table if not exists scores (tenant_id text, student_id text, course_id text, assessment text, score int, max int, date text)`;
  await sql`create table if not exists attendance (tenant_id text, student_id text, course_id text, date text, status text)`;
  await sql`create table if not exists generated_content (id text primary key, tenant_id text, doc jsonb)`;

  const { rows } = await sql`select count(*)::int as n from tenants`;
  if (rows[0].n > 0) return;

  const seed = buildSeed();
  for (const t of seed.tenants) await sql`insert into tenants (id, slug, name, brand) values (${t.id}, ${t.slug}, ${t.name}, ${JSON.stringify(t.brand)}::jsonb)`;
  for (const u of seed.users) await sql`insert into users (username, name, role, tenant_id, salt, hash) values (${u.username}, ${u.name}, ${u.role}, ${u.tenantId}, ${u.salt}, ${u.hash})`;
  for (const c of seed.courses) await sql`insert into courses (id, tenant_id, name, subject, level, teacher) values (${c.id}, ${c.tenantId}, ${JSON.stringify(c.name)}::jsonb, ${c.subject}, ${c.level}, ${c.teacher})`;
  for (const s of seed.students) await sql`insert into students (id, tenant_id, name, nickname, level, guardian) values (${s.id}, ${s.tenantId}, ${s.name}, ${s.nickname}, ${s.level}, ${s.guardian})`;
  for (const e of seed.enrollments) await sql`insert into enrollments (tenant_id, student_id, course_id) values (${e.tenantId}, ${e.studentId}, ${e.courseId})`;
  for (const r of seed.scores) await sql`insert into scores (tenant_id, student_id, course_id, assessment, score, max, date) values (${r.tenantId}, ${r.studentId}, ${r.courseId}, ${r.assessment}, ${r.score}, ${r.max}, ${r.date})`;
  for (const a of seed.attendance) await sql`insert into attendance (tenant_id, student_id, course_id, date, status) values (${a.tenantId}, ${a.studentId}, ${a.courseId}, ${a.date}, ${a.status})`;
}

async function loadFromPg(): Promise<DbDoc> {
  const { sql } = await import("@vercel/postgres");
  await ensureSchemaAndSeed(sql);
  const [tenants, users, courses, students, enrollments, scores, attendance, gc] = await Promise.all([
    sql`select * from tenants`,
    sql`select * from users`,
    sql`select * from courses`,
    sql`select * from students`,
    sql`select * from enrollments`,
    sql`select * from scores`,
    sql`select * from attendance`,
    sql`select * from generated_content`,
  ]);
  return {
    tenants: tenants.rows.map((r) => ({ id: r.id, slug: r.slug, name: r.name, brand: r.brand })),
    users: users.rows.map((r) => ({ username: r.username, name: r.name, role: r.role, tenantId: r.tenant_id, salt: r.salt, hash: r.hash })),
    courses: courses.rows.map((r) => ({ id: r.id, tenantId: r.tenant_id, name: r.name, subject: r.subject, level: r.level, teacher: r.teacher })),
    students: students.rows.map((r) => ({ id: r.id, tenantId: r.tenant_id, name: r.name, nickname: r.nickname, level: r.level, guardian: r.guardian })),
    enrollments: enrollments.rows.map((r) => ({ tenantId: r.tenant_id, studentId: r.student_id, courseId: r.course_id })),
    scores: scores.rows.map((r) => ({ tenantId: r.tenant_id, studentId: r.student_id, courseId: r.course_id, assessment: r.assessment, score: r.score, max: r.max, date: r.date })),
    attendance: attendance.rows.map((r) => ({ tenantId: r.tenant_id, studentId: r.student_id, courseId: r.course_id, date: r.date, status: r.status })),
    generatedContent: gc.rows.map((r) => r.doc as GeneratedContent),
  };
}

// ── Public async interface ───────────────────────────────────────────────────
export async function getDb(): Promise<DbDoc> {
  if (cache) return cache;
  cache = usePg ? await loadFromPg() : loadFromFile();
  return cache;
}

export async function addGeneratedContent(content: GeneratedContent): Promise<void> {
  const db = await getDb();
  db.generatedContent.unshift(content);
  if (usePg) {
    const { sql } = await import("@vercel/postgres");
    await sql`insert into generated_content (id, tenant_id, doc) values (${content.id}, ${content.tenantId}, ${JSON.stringify(content)}::jsonb)`;
  } else {
    writeFile(db);
  }
}

export async function upsertAttendance(records: AttendanceRecord[]): Promise<void> {
  const db = await getDb();
  for (const rec of records) {
    const existing = db.attendance.find(
      (r) => r.tenantId === rec.tenantId && r.courseId === rec.courseId && r.studentId === rec.studentId && r.date === rec.date,
    );
    if (existing) existing.status = rec.status;
    else db.attendance.push(rec);
  }
  if (usePg) {
    const { sql } = await import("@vercel/postgres");
    for (const rec of records) {
      await sql`delete from attendance where tenant_id=${rec.tenantId} and course_id=${rec.courseId} and student_id=${rec.studentId} and date=${rec.date}`;
      await sql`insert into attendance (tenant_id, student_id, course_id, date, status) values (${rec.tenantId}, ${rec.studentId}, ${rec.courseId}, ${rec.date}, ${rec.status})`;
    }
  } else {
    writeFile(db);
  }
}
