"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { SUBJECTS, SUBJECT_LABEL } from "@/lib/subjects";
import type { Difficulty, ExamPaper, GradeLevel, Subject } from "@/lib/types";
import { Badge, Card, PageHeader, Spinner } from "@/components/shared";

const LEVELS: GradeLevel[] = ["ป.6", "ม.1", "ม.2", "ม.3", "ม.4", "ม.5", "ม.6"];
const DIFFS: { value: Difficulty; key: string }[] = [
  { value: "easy", key: "diffEasy" },
  { value: "medium", key: "diffMedium" },
  { value: "hard", key: "diffHard" },
  { value: "mixed", key: "diffMixed" },
];

export default function ExamPage() {
  const { t, tb } = useI18n();
  const [subject, setSubject] = useState<Subject>("math");
  const [level, setLevel] = useState<GradeLevel>("ม.3");
  const [scope, setScope] = useState("สมการกำลังสอง, การแยกตัวประกอบ");
  const [mcqCount, setMcqCount] = useState(5);
  const [shortCount, setShortCount] = useState(3);
  const [difficulty, setDifficulty] = useState<Difficulty>("mixed");
  const [loading, setLoading] = useState(false);
  const [paper, setPaper] = useState<ExamPaper | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    setLoading(true);
    setError("");
    setPaper(null);
    setShowKey(false);
    try {
      const res = await fetch("/api/ai/exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, level, scope, mcqCount, shortCount, difficulty }),
      });
      if (!res.ok) throw new Error("failed");
      setPaper(await res.json());
    } catch {
      setError(t("error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="print:hidden">
        <PageHeader title={t("examTitle")} subtitle={t("examSubtitle")} />

        <Card>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-slate-700">{t("fSubject")}</span>
              <select value={subject} onChange={(e) => setSubject(e.target.value as Subject)} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>{tb(SUBJECT_LABEL[s])}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-slate-700">{t("fLevel")}</span>
              <select value={level} onChange={(e) => setLevel(e.target.value as GradeLevel)} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                {LEVELS.map((l) => (<option key={l} value={l}>{l}</option>))}
              </select>
            </label>
            <label className="block text-sm sm:col-span-2">
              <span className="mb-1 block font-medium text-slate-700">{t("fScope")}</span>
              <input value={scope} onChange={(e) => setScope(e.target.value)} placeholder={t("scopePlaceholder")} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-slate-700">{t("fMcqCount")}</span>
              <input type="number" min={1} max={20} value={mcqCount} onChange={(e) => setMcqCount(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-slate-700">{t("fShortCount")}</span>
              <input type="number" min={0} max={10} value={shortCount} onChange={(e) => setShortCount(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="block text-sm sm:col-span-2">
              <span className="mb-1 block font-medium text-slate-700">{t("fDifficulty")}</span>
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)} className="w-full rounded-lg border border-slate-300 px-3 py-2">
                {DIFFS.map((d) => (<option key={d.value} value={d.value}>{t(d.key)}</option>))}
              </select>
            </label>
          </div>

          <button
            type="button"
            onClick={generate}
            disabled={loading || !scope.trim()}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
          >
            {loading ? (<><Spinner /> {t("generating")}</>) : t("createExam")}
          </button>
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </Card>
      </div>

      {paper && (
        <div className="mt-6">
          {/* toolbar (hidden on print) */}
          <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
            <Badge tone={paper.source === "ai" ? "green" : "amber"}>
              {paper.source === "ai" ? t("aiLive") : t("aiFallback")}
            </Badge>
            <button type="button" onClick={() => setShowKey((v) => !v)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
              {showKey ? t("exHideKey") : t("exShowKey")}
            </button>
            <button type="button" onClick={() => window.print()} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
              🖨 {t("print")}
            </button>
          </div>

          {/* the paper */}
          <Card className="print:border-0 print:shadow-none">
            <div className="border-b border-slate-200 pb-4 text-center">
              <h2 className="text-xl font-bold text-slate-900">{paper.title}</h2>
              <div className="mt-2 flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm text-slate-600">
                <span>{t("exTotalMarks")}: <b>{paper.totalMarks}</b> {t("exMarks")}</span>
                <span>{t("exDuration")}: <b>{paper.durationMin}</b> {t("exMinutes")}</span>
                <span>ชื่อ–สกุล: ______________________</span>
              </div>
            </div>

            {paper.sections.map((section) => (
              <section key={section.id} className="mt-6">
                <h3 className="font-bold text-slate-900">{section.title}</h3>
                <p className="mb-3 text-sm italic text-slate-500">{section.instruction}</p>
                <ol className="space-y-4">
                  {section.items.map((item, i) => (
                    <li key={i} className="text-sm">
                      <div className="flex justify-between gap-3">
                        <p className="font-medium text-slate-800">{i + 1}. {item.prompt}</p>
                        <span className="whitespace-nowrap text-xs text-slate-400">({item.marks} {t("exMarks")})</span>
                      </div>
                      {item.choices && (
                        <ul className="mt-1 grid gap-1 pl-5 sm:grid-cols-2">
                          {item.choices.map((c, ci) => (
                            <li key={ci} className="text-slate-700">
                              {["ก", "ข", "ค", "ง"][ci] ?? String.fromCharCode(65 + ci)}. {c}
                            </li>
                          ))}
                        </ul>
                      )}
                      {!item.choices && <div className="mt-1 h-12 rounded border border-dashed border-slate-200 print:h-16" />}
                      {showKey && (
                        <div className="mt-2 rounded-md border border-emerald-200 bg-emerald-50 p-2 text-xs text-slate-700">
                          <span className="font-semibold text-emerald-700">{t("exAnswerKey")}:</span> {item.answer}
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
}
