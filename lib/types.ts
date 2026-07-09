// Shared domain types for EduOS Tutor Edition (Iteration 1).
// Kept deliberately small — the AI-first MVP only needs enough of the Academic
// domain (PRD §8) for the three AI tools to operate on real data.

export interface Bilingual {
  th: string;
  en: string;
}

export type Lang = "th" | "en";

// ── Auth / RBAC ─────────────────────────────────────────────────────────────
export type Role = "owner" | "director" | "teacher" | "student";

export interface User {
  username: string;
  name: string;
  role: Role;
  tenantId: string;
  salt: string;      // hex
  hash: string;      // hex scrypt(password, salt)
}

// ── Multi-tenant / White-label ──────────────────────────────────────────────
// Brand shades actually used by the UI, each as an "R G B" triplet for CSS vars.
export type BrandShade = "50" | "100" | "300" | "600" | "700" | "800";
export type BrandPalette = Record<BrandShade, string>;

export interface Tenant {
  id: string;
  slug: string;
  name: string;
  brand: BrandPalette;
}

// Thai education levels used by the tutoring-school context.
export type GradeLevel =
  | "ป.4" | "ป.5" | "ป.6"
  | "ม.1" | "ม.2" | "ม.3"
  | "ม.4" | "ม.5" | "ม.6";

export type Subject =
  | "math"
  | "science"
  | "physics"
  | "chemistry"
  | "biology"
  | "english"
  | "thai"
  | "social";

export interface Course {
  id: string;
  tenantId: string;
  name: Bilingual;
  subject: Subject;
  level: GradeLevel;
  teacher: string;
}

export interface Student {
  id: string;
  tenantId: string;
  name: string;         // Thai display name
  nickname: string;
  level: GradeLevel;
  guardian: string;     // parent/guardian name
}

export interface Enrollment {
  tenantId: string;
  studentId: string;
  courseId: string;
}

// A single graded assessment result for a student in a course.
export interface ScoreRecord {
  tenantId: string;
  studentId: string;
  courseId: string;
  assessment: string;   // e.g. "Quiz 1", "Midterm"
  score: number;        // raw score
  max: number;          // out of
  date: string;         // ISO date
}

// One session's attendance mark.
export interface AttendanceRecord {
  tenantId: string;
  studentId: string;
  courseId: string;
  date: string;         // ISO date
  status: "present" | "absent" | "late";
}

// ── AI Content Generator ────────────────────────────────────────────────────

export interface QuizQuestion {
  question: string;
  choices: string[];       // 4 options
  answerIndex: number;     // 0-based index of the correct choice
  explanation: string;
}

export interface GeneratedContent {
  id: string;
  tenantId: string;
  subject: Subject;
  level: GradeLevel;
  topic: string;
  createdAt: string;       // ISO
  source: "ai" | "template";
  lessonObjectives: string[];
  lessonOutline: string[];
  quiz: QuizQuestion[];
  worksheet: string[];     // short-answer / practice prompts
}

// ── AI Learning Insights ────────────────────────────────────────────────────

export type RiskLevel = "low" | "medium" | "high";

export interface StudentInsight {
  studentId: string;
  studentName: string;
  avgScorePct: number;     // 0-100
  attendancePct: number;   // 0-100
  risk: RiskLevel;
  flags: string[];         // short reasons, in Thai
  parentSummary: string;   // parent-friendly Thai paragraph
}

export interface ClassInsight {
  courseId: string;
  courseName: string;
  source: "ai" | "rule";
  headline: string;        // Thai one-liner
  atRiskCount: number;
  students: StudentInsight[];
}

// ── AI Marketing Generator ──────────────────────────────────────────────────

export type MarketingChannel = "facebook" | "line" | "instagram";
export type MarketingTone = "professional" | "friendly" | "trendy";

export interface MarketingResult {
  source: "ai" | "template";
  channel: MarketingChannel;
  headlines: string[];     // 3 ad headline variations
  caption: string;         // main social post body
  hashtags: string[];
  lineBroadcast: string;   // short push-style message
  callToAction: string;
}

// ── AI Homework Review ──────────────────────────────────────────────────────

export type HomeworkVerdict = "correct" | "partial" | "incorrect" | "needs_review";

export interface HomeworkReview {
  source: "ai" | "template";
  score: number;           // 0-100
  verdict: HomeworkVerdict;
  strengths: string[];     // Thai
  improvements: string[];  // Thai
  modelAnswer: string;     // Thai — an ideal/reference answer
  encouragement: string;   // Thai — a supportive closing line
}

// ── AI Analytics (executive report) ─────────────────────────────────────────

export interface CourseBreakdown {
  courseId: string;
  courseName: string;
  studentCount: number;
  avgScorePct: number;     // 0-100
  attendancePct: number;   // 0-100
  atRiskCount: number;
}

export interface SchoolAnalytics {
  source: "ai" | "rule";
  headline: string;                 // Thai one-liner for the director
  totalStudents: number;
  totalCourses: number;
  avgScorePct: number;              // school-wide, 0-100
  avgAttendancePct: number;         // school-wide, 0-100
  atRiskCount: number;              // school-wide
  courses: CourseBreakdown[];
  narrative: string;                // Thai executive summary paragraph
  recommendations: string[];        // Thai action items for the owner
}

// ── AI Exam Generator (full mock-exam paper) ────────────────────────────────

export type Difficulty = "easy" | "medium" | "hard" | "mixed";

export interface ExamItem {
  prompt: string;
  choices?: string[];      // present for multiple-choice items only
  answer: string;          // answer key / model answer
  marks: number;
}

export interface ExamSection {
  id: string;
  title: string;           // e.g. "ตอนที่ 1: ปรนัย"
  instruction: string;
  items: ExamItem[];
}

export interface ExamPaper {
  source: "ai" | "template";
  title: string;
  subject: Subject;
  level: GradeLevel;
  scope: string;
  difficulty: Difficulty;
  totalMarks: number;
  durationMin: number;
  sections: ExamSection[];
}

// ── AI Parent Communicator ──────────────────────────────────────────────────

export type ParentIntent = "progress" | "absence" | "exam" | "praise" | "custom";

export interface ParentMessage {
  source: "ai" | "template";
  studentName: string;
  courseName: string;
  avgScorePct: number;
  attendancePct: number;
  risk: RiskLevel;
  intent: ParentIntent;
  message: string;         // ready-to-send Thai message
}

// ── AI Timetable Scheduler ──────────────────────────────────────────────────

export interface TimetableCell {
  day: string;
  slot: string;
  courseId?: string;
  courseName?: string;
  teacher?: string;
}

export interface Timetable {
  source: "ai" | "rule";
  days: string[];
  slots: string[];
  cells: TimetableCell[];  // one per (day, slot); course fields absent = free
  unplaced: number;        // sessions that couldn't fit without a clash
  notes: string[];         // Thai warnings / observations
  summary: string;         // Thai one-paragraph summary
}
