// AI Timetable Scheduler (PRD Module 12). Scheduling is an algorithm, not a
// generative task — so the deterministic engine below always builds a valid,
// clash-free weekly grid (one course per day+slot; a course's sessions spread
// across distinct days when possible). A Gemini key only rewrites the summary
// prose. Zero-cost: works fully without a key.

import { aiEnabled, generateJson, type GeminiSchema } from "./ai";
import { getCourses } from "./store";
import type { Timetable, TimetableCell } from "./types";

export interface TimetableRequest {
  tenantId: string;
  sessionsPerWeek: number; // per course, 1–5
  days: string[];
  slots: string[];
}

export const DEFAULT_DAYS = ["จันทร์", "พุธ", "ศุกร์", "เสาร์"];
export const DEFAULT_SLOTS = ["17:00–18:30", "18:30–20:00"];

const clamp = (n: number, lo: number, hi: number, fb: number): number =>
  Math.max(lo, Math.min(hi, Math.round(Number.isFinite(n) ? n : fb)));

// Deterministic scheduler — returns the grid + how many sessions didn't fit.
async function schedule(req: TimetableRequest): Promise<{ cells: TimetableCell[]; unplaced: number }> {
  const days = req.days.length ? req.days : DEFAULT_DAYS;
  const slots = req.slots.length ? req.slots : DEFAULT_SLOTS;
  const perCourse = clamp(req.sessionsPerWeek, 1, 5, 2);

  // Empty grid, day-major so we naturally spread across the week first.
  const cells: TimetableCell[] = [];
  for (const day of days) for (const slot of slots) cells.push({ day, slot });

  const courses = await getCourses(req.tenantId);
  const daysUsed = new Map<string, Set<string>>(); // courseId -> set of days
  let unplaced = 0;

  for (const course of courses) {
    daysUsed.set(course.id, new Set());
    for (let s = 0; s < perCourse; s++) {
      const used = daysUsed.get(course.id)!;
      // Pass 1: an empty cell on a day this course doesn't yet occupy.
      let idx = cells.findIndex((c) => !c.courseId && !used.has(c.day));
      // Pass 2: any empty cell.
      if (idx === -1) idx = cells.findIndex((c) => !c.courseId);
      if (idx === -1) {
        unplaced++;
        continue;
      }
      cells[idx] = {
        ...cells[idx],
        courseId: course.id,
        courseName: course.name.th,
        teacher: course.teacher,
      };
      used.add(cells[idx].day);
    }
  }

  return { cells, unplaced };
}

function ruleNotes(unplaced: number, capacity: number, demand: number): string[] {
  const notes: string[] = [];
  notes.push(`ความจุตาราง ${capacity} คาบ · ต้องจัด ${demand} คาบ`);
  if (unplaced > 0)
    notes.push(`⚠ จัดไม่ครบ ${unplaced} คาบ — เพิ่มวันหรือช่วงเวลา หรือลดจำนวนคาบต่อคอร์ส`);
  else notes.push("✓ จัดครบทุกคาบ ไม่มีคาบชนกัน และกระจายคอร์สในหลายวัน");
  return notes;
}

const SCHEMA: GeminiSchema = {
  type: "OBJECT",
  properties: { summary: { type: "STRING" } },
  required: ["summary"],
};

export async function generateTimetable(req: TimetableRequest): Promise<Timetable> {
  const days = req.days.length ? req.days : DEFAULT_DAYS;
  const slots = req.slots.length ? req.slots : DEFAULT_SLOTS;
  const { cells, unplaced } = await schedule(req);

  const capacity = days.length * slots.length;
  const demand = (await getCourses(req.tenantId)).length * clamp(req.sessionsPerWeek, 1, 5, 2);
  const notes = ruleNotes(unplaced, capacity, demand);
  const placed = cells.filter((c) => c.courseId);

  const ruleSummary =
    `จัดตารางสอน ${placed.length} คาบ ใน ${days.length} วัน (${days.join(", ")}) ` +
    `ช่วงเวลา ${slots.join(" / ")} ` +
    (unplaced > 0 ? `ยังจัดไม่ครบ ${unplaced} คาบ` : `ครบทุกคอร์ส ไม่มีคาบชนกัน`);

  if (!aiEnabled()) {
    return { source: "rule", days, slots, cells, unplaced, notes, summary: ruleSummary };
  }

  const prompt = `คุณเป็นผู้ช่วยจัดตารางสอนของโรงเรียนกวดวิชา สรุปตารางสอนด้านล่างเป็นภาษาไทย 2-3 ประโยค
เน้นว่าจัดครบหรือไม่ กระจายวันดีไหม และคำแนะนำถ้าจัดไม่ครบ
ข้อมูลตาราง (JSON):
${JSON.stringify({ days, slots, placed: placed.map((c) => ({ day: c.day, slot: c.slot, course: c.courseName })), unplaced }, null, 2)}`;

  try {
    const raw = await generateJson<{ summary: string }>(prompt, SCHEMA);
    return {
      source: "ai",
      days,
      slots,
      cells,
      unplaced,
      notes,
      summary: raw.summary || ruleSummary,
    };
  } catch {
    return { source: "rule", days, slots, cells, unplaced, notes, summary: ruleSummary };
  }
}
