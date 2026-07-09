"use client";

import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Bilingual, Lang } from "./types";

// Flat dictionary of static UI strings for EduOS. Shape mirrors AI Profit Lab's
// lib/i18n.ts so the pattern is familiar.
const DICT: Record<string, Bilingual> = {
  appTitle: { th: "EduOS", en: "EduOS" },
  appSubtitle: {
    th: "ระบบจัดการโรงเรียนกวดวิชา ขับเคลื่อนด้วย AI",
    en: "AI-powered Tutoring School OS",
  },
  tutorEdition: { th: "Tutor Edition", en: "Tutor Edition" },

  // nav
  navHome: { th: "หน้าหลัก", en: "Home" },
  navContent: { th: "สร้างสื่อการสอน AI", en: "AI Content" },
  navTutor: { th: "AI ติวเตอร์", en: "AI Tutor" },
  navInsights: { th: "วิเคราะห์ผู้เรียน AI", en: "AI Insights" },
  navMarketing: { th: "การตลาด AI", en: "AI Marketing" },
  navHomework: { th: "ตรวจการบ้าน AI", en: "AI Homework" },
  navAnalytics: { th: "รายงานผู้บริหาร AI", en: "AI Analytics" },
  navExam: { th: "ออกข้อสอบ AI", en: "AI Exam" },
  navAttendance: { th: "เช็กชื่อ", en: "Attendance" },
  signOut: { th: "ออกจากระบบ", en: "Sign out" },
  navParent: { th: "แชตผู้ปกครอง AI", en: "AI Parent Chat" },
  navTimetable: { th: "จัดตารางสอน AI", en: "AI Timetable" },

  // roles
  roleLabel: { th: "บทบาท", en: "Role" },
  roleTeacher: { th: "ครู", en: "Teacher" },
  roleStudent: { th: "นักเรียน", en: "Student" },
  roleDirector: { th: "ผู้อำนวยการ", en: "Director" },

  // home dashboard
  dashTitle: { th: "ภาพรวมโรงเรียน", en: "School Overview" },
  dashSubtitle: {
    th: "เครื่องมือ AI สำหรับครูและนักเรียน พร้อมข้อมูลห้องเรียนจริง",
    en: "AI tools for teachers & students, with live classroom data",
  },
  northStar: { th: "ชั่วโมงเรียนรู้ที่ใช้งานจริง / เดือน", en: "Active Learning Hours / Month" },
  kpiStudents: { th: "นักเรียน", en: "Students" },
  kpiCourses: { th: "คอร์ส", en: "Courses" },
  kpiContent: { th: "สื่อที่สร้างแล้ว", en: "Content Created" },
  roster: { th: "รายชื่อนักเรียน", en: "Student Roster" },
  colName: { th: "ชื่อ", en: "Name" },
  colNickname: { th: "ชื่อเล่น", en: "Nickname" },
  colLevel: { th: "ระดับชั้น", en: "Level" },
  colGuardian: { th: "ผู้ปกครอง", en: "Guardian" },
  openTool: { th: "เปิดใช้งาน", en: "Open" },

  // AI badges
  aiLive: { th: "AI พร้อมใช้งาน (Gemini)", en: "AI live (Gemini)" },
  aiFallback: { th: "โหมดสำรอง (ไม่มีคีย์ — ฟรี)", en: "Fallback mode (no key — free)" },

  // content tool
  contentTitle: { th: "สร้างสื่อการสอนด้วย AI", en: "AI Content Generator" },
  contentSubtitle: {
    th: "เลือกวิชา ระดับชั้น และหัวข้อ ระบบจะสร้างแผนการสอน ข้อสอบ และใบงานให้",
    en: "Pick subject, level & topic — get a lesson plan, quiz & worksheet",
  },
  fSubject: { th: "วิชา", en: "Subject" },
  fLevel: { th: "ระดับชั้น", en: "Level" },
  fTopic: { th: "หัวข้อ", en: "Topic" },
  fNumQuestions: { th: "จำนวนข้อสอบ", en: "Number of questions" },
  generate: { th: "สร้างสื่อการสอน", en: "Generate" },
  generating: { th: "กำลังสร้าง…", en: "Generating…" },
  objectives: { th: "จุดประสงค์การเรียนรู้", en: "Learning Objectives" },
  outline: { th: "ลำดับการสอน", en: "Lesson Outline" },
  quiz: { th: "ข้อสอบปรนัย", en: "Quiz" },
  worksheet: { th: "ใบงาน", en: "Worksheet" },
  answer: { th: "เฉลย", en: "Answer" },
  explanation: { th: "คำอธิบาย", en: "Explanation" },
  topicPlaceholder: { th: "เช่น สมการกำลังสอง", en: "e.g. Quadratic equations" },

  // tutor
  tutorTitle: { th: "AI ติวเตอร์", en: "AI Tutor" },
  tutorSubtitle: {
    th: "ถามได้ทุกวิชา ติวเตอร์จะช่วยชวนคิดทีละขั้น",
    en: "Ask anything — the tutor guides you step by step",
  },
  tutorPlaceholder: { th: "พิมพ์คำถามที่อยากถาม…", en: "Type your question…" },
  send: { th: "ส่ง", en: "Send" },
  thinking: { th: "กำลังคิด…", en: "Thinking…" },
  tutorEmpty: {
    th: "เริ่มถามคำถามการเรียนได้เลย เช่น ‘ช่วยอธิบายทฤษฎีบทพีทาโกรัสหน่อย’",
    en: "Ask a study question, e.g. ‘Explain the Pythagorean theorem’",
  },
  you: { th: "คุณ", en: "You" },
  tutor: { th: "ติวเตอร์", en: "Tutor" },

  // insights
  insightsTitle: { th: "วิเคราะห์ผู้เรียนด้วย AI", en: "AI Learning Insights" },
  insightsSubtitle: {
    th: "สรุปคะแนน การมาเรียน และนักเรียนที่ต้องเฝ้าระวัง พร้อมข้อความถึงผู้ปกครอง",
    en: "Scores, attendance, at-risk flags & parent-ready summaries",
  },
  selectCourse: { th: "เลือกห้องเรียน", en: "Select course" },
  analyze: { th: "วิเคราะห์", en: "Analyze" },
  analyzing: { th: "กำลังวิเคราะห์…", en: "Analyzing…" },
  atRisk: { th: "ต้องเฝ้าระวัง", en: "At risk" },
  avgScore: { th: "คะแนนเฉลี่ย", en: "Avg score" },
  attendance: { th: "การมาเรียน", en: "Attendance" },
  riskLevel: { th: "ระดับความเสี่ยง", en: "Risk" },
  riskLow: { th: "ปกติ", en: "Low" },
  riskMedium: { th: "ปานกลาง", en: "Medium" },
  riskHigh: { th: "สูง", en: "High" },
  parentSummary: { th: "ข้อความถึงผู้ปกครอง", en: "Parent Summary" },
  flags: { th: "จุดที่ต้องดูแล", en: "Flags" },

  // marketing
  marketingTitle: { th: "สร้างคอนเทนต์การตลาดด้วย AI", en: "AI Marketing Generator" },
  marketingSubtitle: {
    th: "ใส่คอร์สและโปรโมชั่น ระบบสร้างพาดหัว แคปชั่น แฮชแท็ก และข้อความ LINE ให้",
    en: "Turn a promo into ad headlines, captions, hashtags & a LINE message",
  },
  fCourseName: { th: "ชื่อคอร์ส", en: "Course name" },
  fPromotion: { th: "โปรโมชั่น", en: "Promotion" },
  fAudience: { th: "กลุ่มเป้าหมาย", en: "Target audience" },
  fChannel: { th: "ช่องทาง", en: "Channel" },
  fTone: { th: "โทนภาษา", en: "Tone" },
  toneProfessional: { th: "ทางการ", en: "Professional" },
  toneFriendly: { th: "เป็นกันเอง", en: "Friendly" },
  toneTrendy: { th: "วัยรุ่น", en: "Trendy" },
  courseNamePlaceholder: { th: "เช่น คอร์สคณิต ม.3 เทอม 1", en: "e.g. Math M.3 Term 1" },
  promotionPlaceholder: { th: "เช่น ลด 20% สมัครก่อนสิ้นเดือน", en: "e.g. 20% off before month-end" },
  audiencePlaceholder: { th: "เช่น นักเรียน ม.ต้นที่อยากปูพื้น", en: "e.g. Lower-secondary students" },
  mkHeadlines: { th: "พาดหัวโฆษณา", en: "Ad Headlines" },
  mkCaption: { th: "แคปชั่นโพสต์", en: "Post Caption" },
  mkHashtags: { th: "แฮชแท็ก", en: "Hashtags" },
  mkLine: { th: "ข้อความ LINE Broadcast", en: "LINE Broadcast" },
  mkCta: { th: "ประโยคปิดการขาย", en: "Call to Action" },
  copy: { th: "คัดลอก", en: "Copy" },
  copied: { th: "คัดลอกแล้ว ✓", en: "Copied ✓" },

  // homework review
  homeworkTitle: { th: "ตรวจการบ้านด้วย AI", en: "AI Homework Review" },
  homeworkSubtitle: {
    th: "วางโจทย์และคำตอบนักเรียน AI ตรวจให้คะแนน พร้อมฟีดแบ็กและเฉลย",
    en: "Paste a question + a student's answer — get a graded review & model answer",
  },
  fQuestion: { th: "โจทย์ / คำถาม", en: "Question" },
  fStudentAnswer: { th: "คำตอบของนักเรียน", en: "Student's answer" },
  fRubric: { th: "เกณฑ์การให้คะแนน (ไม่บังคับ)", en: "Rubric (optional)" },
  questionPlaceholder: { th: "เช่น จงแก้สมการ x² - 5x + 6 = 0", en: "e.g. Solve x² - 5x + 6 = 0" },
  answerPlaceholder: { th: "วางคำตอบที่นักเรียนเขียนมา…", en: "Paste the student's answer…" },
  rubricPlaceholder: { th: "เช่น ต้องแสดงวิธีทำและตอบ x = 2, 3", en: "e.g. Must show steps; answer x = 2, 3" },
  review: { th: "ตรวจให้คะแนน", en: "Grade it" },
  reviewing: { th: "กำลังตรวจ…", en: "Grading…" },
  hwScore: { th: "คะแนน", en: "Score" },
  hwVerdict: { th: "ผลการตรวจ", en: "Verdict" },
  verdictCorrect: { th: "ถูกต้อง", en: "Correct" },
  verdictPartial: { th: "ถูกบางส่วน", en: "Partially correct" },
  verdictIncorrect: { th: "ยังไม่ถูก", en: "Incorrect" },
  verdictNeedsReview: { th: "ครูตรวจเอง", en: "Needs teacher review" },
  hwStrengths: { th: "จุดที่ทำได้ดี", en: "Strengths" },
  hwImprovements: { th: "สิ่งที่ควรพัฒนา", en: "Improvements" },
  hwModelAnswer: { th: "เฉลยแนะนำ", en: "Model Answer" },
  hwEncouragement: { th: "กำลังใจจากครู", en: "Encouragement" },

  // analytics (executive report)
  analyticsTitle: { th: "รายงานผู้บริหารด้วย AI", en: "AI Executive Analytics" },
  analyticsSubtitle: {
    th: "สรุปภาพรวมทั้งโรงเรียนจากข้อมูลจริง พร้อมข้อเสนอแนะเชิงกลยุทธ์",
    en: "School-wide summary from live data, with strategic recommendations",
  },
  refresh: { th: "รีเฟรชรายงาน", en: "Refresh report" },
  anTotalStudents: { th: "นักเรียนทั้งหมด", en: "Total students" },
  anCourses: { th: "จำนวนคอร์ส", en: "Courses" },
  anAvgScore: { th: "คะแนนเฉลี่ยรวม", en: "Avg score" },
  anAttendance: { th: "อัตรามาเรียน", en: "Attendance" },
  anAtRisk: { th: "ต้องเฝ้าระวัง", en: "At risk" },
  anSummary: { th: "บทสรุปผู้บริหาร", en: "Executive Summary" },
  anRecommendations: { th: "ข้อเสนอแนะ", en: "Recommendations" },
  anByCourse: { th: "แยกตามคอร์ส", en: "By Course" },
  anCourseName: { th: "คอร์ส", en: "Course" },
  anStudents: { th: "นักเรียน", en: "Students" },

  // exam generator
  examTitle: { th: "ออกข้อสอบเสมือนจริงด้วย AI", en: "AI Exam Generator" },
  examSubtitle: {
    th: "สร้างข้อสอบทั้งชุด (ปรนัย + อัตนัย) พร้อมคะแนน เวลาสอบ และเฉลย",
    en: "Full mock-exam paper (MCQ + written) with marks, time & answer key",
  },
  fScope: { th: "ขอบเขตเนื้อหา", en: "Content scope" },
  scopePlaceholder: { th: "เช่น สมการกำลังสอง, พาราโบลา", en: "e.g. Quadratic equations, parabolas" },
  fMcqCount: { th: "จำนวนข้อปรนัย", en: "MCQ count" },
  fShortCount: { th: "จำนวนข้ออัตนัย", en: "Written count" },
  fDifficulty: { th: "ระดับความยาก", en: "Difficulty" },
  diffEasy: { th: "ง่าย", en: "Easy" },
  diffMedium: { th: "ปานกลาง", en: "Medium" },
  diffHard: { th: "ยาก", en: "Hard" },
  diffMixed: { th: "คละระดับ", en: "Mixed" },
  createExam: { th: "สร้างข้อสอบ", en: "Generate exam" },
  exTotalMarks: { th: "คะแนนเต็ม", en: "Total marks" },
  exDuration: { th: "เวลาสอบ", en: "Duration" },
  exMinutes: { th: "นาที", en: "min" },
  exMarks: { th: "คะแนน", en: "marks" },
  exShowKey: { th: "แสดงเฉลย", en: "Show answer key" },
  exHideKey: { th: "ซ่อนเฉลย", en: "Hide answer key" },
  exAnswerKey: { th: "เฉลย", en: "Answer key" },
  print: { th: "พิมพ์ / บันทึก PDF", en: "Print / Save PDF" },

  // parent communicator
  parentTitle: { th: "ร่างข้อความถึงผู้ปกครองด้วย AI", en: "AI Parent Communicator" },
  parentSubtitle: {
    th: "เลือกนักเรียนและวัตถุประสงค์ AI ร่างข้อความจากข้อมูลจริง พร้อมส่ง LINE",
    en: "Pick a student & purpose — AI drafts a message from real data, ready to send",
  },
  fStudent: { th: "นักเรียน", en: "Student" },
  fIntent: { th: "วัตถุประสงค์", en: "Purpose" },
  intentProgress: { th: "อัปเดตความก้าวหน้า", en: "Progress update" },
  intentAbsence: { th: "เรื่องการขาดเรียน", en: "Absence follow-up" },
  intentExam: { th: "เตือนสอบ", en: "Exam reminder" },
  intentPraise: { th: "ชมเชย", en: "Praise" },
  intentCustom: { th: "ระบุเอง", en: "Custom" },
  fCustomNote: { th: "รายละเอียดเพิ่มเติม", en: "Extra note" },
  customNotePlaceholder: { th: "ระบุเนื้อหาที่อยากสื่อถึงผู้ปกครอง…", en: "What to tell the parent…" },
  draft: { th: "ร่างข้อความ", en: "Draft message" },
  drafting: { th: "กำลังร่าง…", en: "Drafting…" },
  pmDataUsed: { th: "ข้อมูลที่ใช้อ้างอิง", en: "Data used" },
  pmMessage: { th: "ข้อความถึงผู้ปกครอง", en: "Parent Message" },

  // timetable
  timetableTitle: { th: "จัดตารางสอนด้วย AI", en: "AI Timetable Scheduler" },
  timetableSubtitle: {
    th: "สร้างตารางสอนรายสัปดาห์แบบไม่ชนกัน กระจายคอร์สในหลายวัน",
    en: "Build a clash-free weekly timetable, courses spread across days",
  },
  fSessionsPerWeek: { th: "คาบต่อสัปดาห์ (ต่อคอร์ส)", en: "Sessions/week per course" },
  fDays: { th: "วันที่สอน", en: "Teaching days" },
  fSlots: { th: "ช่วงเวลา", en: "Time slots" },
  buildTimetable: { th: "จัดตาราง", en: "Build timetable" },
  building: { th: "กำลังจัด…", en: "Scheduling…" },
  ttFree: { th: "ว่าง", en: "Free" },
  ttSummary: { th: "สรุป", en: "Summary" },
  ttNotes: { th: "หมายเหตุ", en: "Notes" },

  // login
  loginTitle: { th: "เข้าสู่ระบบ EduOS", en: "Sign in to EduOS" },
  loginSubtitle: { th: "ระบบจัดการโรงเรียนกวดวิชา ขับเคลื่อนด้วย AI", en: "AI-powered tutoring school OS" },
  username: { th: "ชื่อผู้ใช้", en: "Username" },
  password: { th: "รหัสผ่าน", en: "Password" },
  signIn: { th: "เข้าสู่ระบบ", en: "Sign in" },
  signingIn: { th: "กำลังเข้าสู่ระบบ…", en: "Signing in…" },
  loginError: { th: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง", en: "Invalid username or password" },
  demoAccounts: { th: "บัญชีทดลอง (คลิกเพื่อกรอกอัตโนมัติ)", en: "Demo accounts (click to fill)" },

  // attendance
  attendanceTitle: { th: "เช็กชื่อเข้าเรียน", en: "Attendance" },
  attendanceSubtitle: {
    th: "บันทึกการเข้าเรียน — ข้อมูลถูกบันทึกถาวรและส่งต่อไปวิเคราะห์ผู้เรียนอัตโนมัติ",
    en: "Record attendance — saved permanently and feeds AI Insights automatically",
  },
  atCourse: { th: "คอร์ส", en: "Course" },
  atDate: { th: "วันที่", en: "Date" },
  atPresent: { th: "มา", en: "Present" },
  atLate: { th: "สาย", en: "Late" },
  atAbsent: { th: "ขาด", en: "Absent" },
  atSave: { th: "บันทึกการเช็กชื่อ", en: "Save attendance" },
  atSaving: { th: "กำลังบันทึก…", en: "Saving…" },
  atSaved: { th: "บันทึกแล้ว ✓ (ข้อมูลถาวร)", en: "Saved ✓ (persisted)" },

  // misc
  error: { th: "เกิดข้อผิดพลาด ลองใหม่อีกครั้ง", en: "Something went wrong. Please retry." },
  notFinancialAdvice: { th: "", en: "" },
  footer: {
    th: "EduOS — ระบบปฏิบัติการสำหรับธุรกิจการศึกษา · เวอร์ชันสาธิต (Iteration 1)",
    en: "EduOS — the OS for education businesses · Demo build (Iteration 1)",
  },
};

interface I18nContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
  tb: (b: Bilingual) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("th");

  useEffect(() => {
    const saved = typeof window !== "undefined" ? window.localStorage.getItem("eduos-lang") : null;
    if (saved === "th" || saved === "en") setLangState(saved);
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    if (typeof window !== "undefined") window.localStorage.setItem("eduos-lang", l);
  }, []);

  const t = useCallback((key: string) => DICT[key]?.[lang] ?? key, [lang]);
  const tb = useCallback((b: Bilingual) => b?.[lang] ?? b?.th ?? "", [lang]);

  const value = useMemo(() => ({ lang, setLang, t, tb }), [lang, setLang, t, tb]);
  return createElement(I18nContext.Provider, { value }, children);
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
