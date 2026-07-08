"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { ParentIntent, ParentMessage, RiskLevel } from "@/lib/types";
import { Badge, Card, PageHeader, Spinner } from "./shared";

interface StudentLite {
  id: string;
  name: string;
  nickname: string;
  guardian: string;
}

const INTENTS: { value: ParentIntent; key: string }[] = [
  { value: "progress", key: "intentProgress" },
  { value: "absence", key: "intentAbsence" },
  { value: "exam", key: "intentExam" },
  { value: "praise", key: "intentPraise" },
  { value: "custom", key: "intentCustom" },
];

const RISK_TONE: Record<RiskLevel, "green" | "amber" | "red"> = { low: "green", medium: "amber", high: "red" };
const RISK_KEY: Record<RiskLevel, string> = { low: "riskLow", medium: "riskMedium", high: "riskHigh" };

export function ParentClient({ students }: { students: StudentLite[] }) {
  const { t } = useI18n();
  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const [intent, setIntent] = useState<ParentIntent>("progress");
  const [customNote, setCustomNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ParentMessage | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function draft() {
    setLoading(true);
    setError("");
    setResult(null);
    setCopied(false);
    try {
      const res = await fetch("/api/ai/parent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, intent, customNote }),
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
      <PageHeader title={t("parentTitle")} subtitle={t("parentSubtitle")} />

      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{t("fStudent")}</span>
            <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2">
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.nickname})</option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{t("fIntent")}</span>
            <select value={intent} onChange={(e) => setIntent(e.target.value as ParentIntent)} className="w-full rounded-lg border border-slate-300 px-3 py-2">
              {INTENTS.map((it) => (<option key={it.value} value={it.value}>{t(it.key)}</option>))}
            </select>
          </label>
          {intent === "custom" && (
            <label className="block text-sm sm:col-span-2">
              <span className="mb-1 block font-medium text-slate-700">{t("fCustomNote")}</span>
              <textarea value={customNote} onChange={(e) => setCustomNote(e.target.value)} placeholder={t("customNotePlaceholder")} rows={2} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
          )}
        </div>

        <button
          type="button"
          onClick={draft}
          disabled={loading || !studentId}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {loading ? (<><Spinner /> {t("drafting")}</>) : t("draft")}
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </Card>

      {result && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={result.source === "ai" ? "green" : "amber"}>
              {result.source === "ai" ? t("aiLive") : t("aiFallback")}
            </Badge>
            <Badge tone={RISK_TONE[result.risk]}>{t(RISK_KEY[result.risk])}</Badge>
          </div>

          <Card>
            <div className="mb-2 text-xs font-medium text-slate-400">{t("pmDataUsed")}</div>
            <div className="flex flex-wrap gap-4 text-sm text-slate-600">
              <span>{result.studentName}</span>
              <span>{result.courseName}</span>
              <span>{t("avgScore")}: <b className="text-slate-800">{result.avgScorePct}%</b></span>
              <span>{t("attendance")}: <b className="text-slate-800">{result.attendancePct}%</b></span>
            </div>
          </Card>

          <Card>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">💬 {t("pmMessage")}</h3>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(result.message);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  } catch {
                    /* clipboard blocked */
                  }
                }}
                className="text-xs font-medium text-brand-600 hover:underline"
              >
                {copied ? t("copied") : t("copy")}
              </button>
            </div>
            <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm leading-relaxed text-slate-700">
              {result.message}
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
