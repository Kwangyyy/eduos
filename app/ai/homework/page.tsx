"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { SUBJECTS, SUBJECT_LABEL } from "@/lib/subjects";
import type { GradeLevel, HomeworkReview, HomeworkVerdict, Subject } from "@/lib/types";
import { Badge, Card, PageHeader, Spinner } from "@/components/shared";

const LEVELS: GradeLevel[] = ["ป.6", "ม.1", "ม.2", "ม.3", "ม.4", "ม.5", "ม.6"];

const VERDICT_TONE: Record<HomeworkVerdict, "green" | "amber" | "red" | "slate"> = {
  correct: "green",
  partial: "amber",
  incorrect: "red",
  needs_review: "slate",
};
const VERDICT_KEY: Record<HomeworkVerdict, string> = {
  correct: "verdictCorrect",
  partial: "verdictPartial",
  incorrect: "verdictIncorrect",
  needs_review: "verdictNeedsReview",
};

function scoreColor(score: number): string {
  if (score >= 80) return "text-emerald-600";
  if (score >= 50) return "text-amber-600";
  return "text-red-600";
}

export default function HomeworkPage() {
  const { t, tb } = useI18n();
  const [subject, setSubject] = useState<Subject>("math");
  const [level, setLevel] = useState<GradeLevel>("ม.3");
  const [question, setQuestion] = useState("จงแก้สมการ x² - 5x + 6 = 0");
  const [studentAnswer, setStudentAnswer] = useState("x = 2 และ x = 3 เพราะแยกตัวประกอบได้ (x-2)(x-3)=0");
  const [rubric, setRubric] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<HomeworkReview | null>(null);
  const [error, setError] = useState("");

  async function grade() {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/ai/homework", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, level, question, studentAnswer, rubric }),
      });
      if (!res.ok) throw new Error("failed");
      setResult(await res.json());
    } catch {
      setError(t("error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader title={t("homeworkTitle")} subtitle={t("homeworkSubtitle")} />

      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{t("fSubject")}</span>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value as Subject)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {tb(SUBJECT_LABEL[s])}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{t("fLevel")}</span>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as GradeLevel)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm sm:col-span-2">
            <span className="mb-1 block font-medium text-slate-700">{t("fQuestion")}</span>
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={t("questionPlaceholder")}
              rows={2}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="block text-sm sm:col-span-2">
            <span className="mb-1 block font-medium text-slate-700">{t("fStudentAnswer")}</span>
            <textarea
              value={studentAnswer}
              onChange={(e) => setStudentAnswer(e.target.value)}
              placeholder={t("answerPlaceholder")}
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="block text-sm sm:col-span-2">
            <span className="mb-1 block font-medium text-slate-700">{t("fRubric")}</span>
            <input
              value={rubric}
              onChange={(e) => setRubric(e.target.value)}
              placeholder={t("rubricPlaceholder")}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={grade}
          disabled={loading || !question.trim() || !studentAnswer.trim()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Spinner /> {t("reviewing")}
            </>
          ) : (
            t("review")
          )}
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </Card>

      {result && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone={result.source === "ai" ? "green" : "amber"}>
              {result.source === "ai" ? t("aiLive") : t("aiFallback")}
            </Badge>
            <Badge tone={VERDICT_TONE[result.verdict]}>{t(VERDICT_KEY[result.verdict])}</Badge>
            {result.verdict !== "needs_review" && (
              <span className="text-sm text-slate-500">
                {t("hwScore")}:{" "}
                <b className={`text-lg ${scoreColor(result.score)}`}>{result.score}</b>
                <span className="text-slate-400"> / 100</span>
              </span>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <h3 className="mb-2 font-semibold text-emerald-700">✅ {t("hwStrengths")}</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
                {result.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </Card>
            <Card>
              <h3 className="mb-2 font-semibold text-amber-700">🔧 {t("hwImprovements")}</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
                {result.improvements.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </Card>
          </div>

          <Card>
            <h3 className="mb-2 font-semibold text-slate-900">💡 {t("hwModelAnswer")}</h3>
            <p className="whitespace-pre-wrap text-sm text-slate-700">{result.modelAnswer}</p>
          </Card>

          <Card className="bg-brand-50">
            <h3 className="mb-1 text-sm font-medium text-brand-700">💬 {t("hwEncouragement")}</h3>
            <p className="font-medium text-slate-800">{result.encouragement}</p>
          </Card>
        </div>
      )}
    </div>
  );
}
