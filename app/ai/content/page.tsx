"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { SUBJECTS, SUBJECT_LABEL } from "@/lib/subjects";
import type { GeneratedContent, GradeLevel, Subject } from "@/lib/types";
import { Badge, Card, PageHeader, Spinner } from "@/components/shared";

const LEVELS: GradeLevel[] = ["ป.6", "ม.1", "ม.2", "ม.3", "ม.4", "ม.5", "ม.6"];

export default function ContentPage() {
  const { t, tb } = useI18n();
  const [subject, setSubject] = useState<Subject>("math");
  const [level, setLevel] = useState<GradeLevel>("ม.3");
  const [topic, setTopic] = useState("สมการกำลังสอง");
  const [numQuestions, setNumQuestions] = useState(5);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GeneratedContent | null>(null);
  const [error, setError] = useState("");
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});

  async function generate() {
    setLoading(true);
    setError("");
    setResult(null);
    setRevealed({});
    try {
      const res = await fetch("/api/ai/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, level, topic, numQuestions }),
      });
      if (!res.ok) throw new Error("request failed");
      setResult(await res.json());
    } catch {
      setError(t("error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader title={t("contentTitle")} subtitle={t("contentSubtitle")} />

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
            <span className="mb-1 block font-medium text-slate-700">{t("fTopic")}</span>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={t("topicPlaceholder")}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{t("fNumQuestions")}</span>
            <input
              type="number"
              min={1}
              max={10}
              value={numQuestions}
              onChange={(e) => setNumQuestions(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={generate}
          disabled={loading || !topic.trim()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Spinner /> {t("generating")}
            </>
          ) : (
            t("generate")
          )}
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </Card>

      {result && (
        <div className="mt-6 space-y-5">
          <div className="flex items-center gap-2">
            <Badge tone={result.source === "ai" ? "green" : "amber"}>
              {result.source === "ai" ? t("aiLive") : t("aiFallback")}
            </Badge>
            <span className="text-sm text-slate-500">
              {tb(SUBJECT_LABEL[result.subject])} · {result.level} · {result.topic}
            </span>
          </div>

          <Card>
            <h3 className="mb-2 font-semibold text-slate-900">🎯 {t("objectives")}</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
              {result.lessonObjectives.map((o, i) => (
                <li key={i}>{o}</li>
              ))}
            </ul>
          </Card>

          <Card>
            <h3 className="mb-2 font-semibold text-slate-900">📚 {t("outline")}</h3>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
              {result.lessonOutline.map((o, i) => (
                <li key={i}>{o}</li>
              ))}
            </ol>
          </Card>

          <Card>
            <h3 className="mb-3 font-semibold text-slate-900">
              ✍️ {t("quiz")} ({result.quiz.length})
            </h3>
            <div className="space-y-4">
              {result.quiz.map((q, i) => (
                <div key={i} className="rounded-xl bg-slate-50 p-4">
                  <p className="font-medium text-slate-800">{q.question}</p>
                  <ul className="mt-2 space-y-1 text-sm">
                    {q.choices.map((c, ci) => {
                      const isAnswer = ci === q.answerIndex;
                      const show = revealed[i];
                      return (
                        <li
                          key={ci}
                          className={`rounded-md px-2 py-1 ${
                            show && isAnswer ? "bg-emerald-100 font-medium text-emerald-800" : "text-slate-700"
                          }`}
                        >
                          {String.fromCharCode(65 + ci)}. {c}
                        </li>
                      );
                    })}
                  </ul>
                  <button
                    type="button"
                    onClick={() => setRevealed((r) => ({ ...r, [i]: !r[i] }))}
                    className="mt-2 text-xs font-medium text-brand-600 hover:underline"
                  >
                    {revealed[i] ? "▲" : "▼"} {t("answer")}
                  </button>
                  {revealed[i] && (
                    <div className="mt-2 rounded-md border border-emerald-200 bg-emerald-50 p-2 text-xs text-slate-700">
                      <span className="font-semibold text-emerald-700">
                        {t("answer")}: {String.fromCharCode(65 + q.answerIndex)}
                      </span>
                      <p className="mt-1">
                        <span className="font-medium">{t("explanation")}:</span> {q.explanation}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h3 className="mb-2 font-semibold text-slate-900">📄 {t("worksheet")}</h3>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
              {result.worksheet.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ol>
          </Card>
        </div>
      )}
    </div>
  );
}
