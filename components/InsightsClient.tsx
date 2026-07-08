"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { Bilingual, ClassInsight, RiskLevel } from "@/lib/types";
import { Badge, Card, PageHeader, Spinner } from "./shared";

const RISK_TONE: Record<RiskLevel, "green" | "amber" | "red"> = {
  low: "green",
  medium: "amber",
  high: "red",
};
const RISK_KEY: Record<RiskLevel, string> = {
  low: "riskLow",
  medium: "riskMedium",
  high: "riskHigh",
};

export function InsightsClient({ courses }: { courses: { id: string; name: Bilingual }[] }) {
  const { t, tb } = useI18n();
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ClassInsight | null>(null);
  const [error, setError] = useState("");

  async function analyze() {
    setLoading(true);
    setError("");
    setData(null);
    try {
      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId }),
      });
      if (!res.ok) throw new Error("failed");
      setData(await res.json());
    } catch {
      setError(t("error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader title={t("insightsTitle")} subtitle={t("insightsSubtitle")} />

      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{t("selectCourse")}</span>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {tb(c.name)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={analyze}
            disabled={loading || !courseId}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Spinner /> {t("analyzing")}
              </>
            ) : (
              t("analyze")
            )}
          </button>
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </Card>

      {data && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={data.source === "ai" ? "green" : "amber"}>
              {data.source === "ai" ? t("aiLive") : t("aiFallback")}
            </Badge>
            <Badge tone={data.atRiskCount > 0 ? "red" : "green"}>
              {t("atRisk")}: {data.atRiskCount}
            </Badge>
          </div>
          <p className="text-lg font-semibold text-slate-900">{data.headline}</p>

          <div className="grid gap-4 md:grid-cols-2">
            {data.students.map((s) => (
              <Card key={s.studentId}>
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-slate-900">{s.studentName}</div>
                  <Badge tone={RISK_TONE[s.risk]}>{t(RISK_KEY[s.risk])}</Badge>
                </div>
                <div className="mt-2 flex gap-4 text-sm text-slate-600">
                  <span>
                    {t("avgScore")}: <b className="text-slate-800">{s.avgScorePct}%</b>
                  </span>
                  <span>
                    {t("attendance")}: <b className="text-slate-800">{s.attendancePct}%</b>
                  </span>
                </div>
                {s.flags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {s.flags.map((f, i) => (
                      <span key={i} className="rounded-md bg-amber-50 px-2 py-0.5 text-xs text-amber-800">
                        {f}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                  <div className="mb-1 text-xs font-medium text-slate-400">{t("parentSummary")}</div>
                  {s.parentSummary}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
