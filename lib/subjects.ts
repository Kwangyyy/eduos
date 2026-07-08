// Shared subject/level label helpers used by both server libs and UI.
import type { Bilingual, Subject } from "./types";

export const SUBJECT_LABEL: Record<Subject, Bilingual> = {
  math: { th: "คณิตศาสตร์", en: "Mathematics" },
  science: { th: "วิทยาศาสตร์", en: "Science" },
  physics: { th: "ฟิสิกส์", en: "Physics" },
  chemistry: { th: "เคมี", en: "Chemistry" },
  biology: { th: "ชีววิทยา", en: "Biology" },
  english: { th: "ภาษาอังกฤษ", en: "English" },
  thai: { th: "ภาษาไทย", en: "Thai" },
  social: { th: "สังคมศึกษา", en: "Social Studies" },
};

export const SUBJECTS: Subject[] = [
  "math", "science", "physics", "chemistry", "biology", "english", "thai", "social",
];
