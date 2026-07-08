"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { SchoolAnalytics } from "@/lib/types";
import { Badge, Card, PageHeader, Spinner } from "@/components/shared";

function scoreColor(pct: number): string {
  if (pct >= 75) return "text-emerald-600";
  if (pct >= 55) return "text-amber-600";
  return "text-red-600";
}

export default function AnalyticsPage() {
  const { t } = useI18n();
  const [data, setData] = useState<SchoolAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/ai/analytics", { cache: "no-store" });
      if (!res.ok) throw new Error("failed");
      setData(await res.json());
    } catch {
      setError(t("error"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader title={t("analyticsTitle")} subtitle={t("analyticsSubtitle")} />
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          {loading ? <Spinner /> : "↻"} {t("refresh")}
        </button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {loading && !data && (
        <Card>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Spinner /> {t("analyzing")}
          </div>
        </Card>
      )}

      {data && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={data.source === "ai" ? "green" : "amber"}>
              {data.source === "ai" ? t("aiLive") : t("aiFallback")}
            </Badge>
          </div>

          <p className="text-lg font-semibold text-slate-900">{data.headline}</p>

          {/* KPI strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Card>
              <div className="text-2xl font-bold text-slate-900">{data.totalStudents}</div>
              <div className="mt-1 text-xs text-slate-500">{t("anTotalStudents")}</div>
            </Card>
            <Card>
              <div className="text-2xl font-bold text-slate-900">{data.totalCourses}</div>
              <div className="mt-1 text-xs text-slate-500">{t("anCourses")}</div>
            </Card>
            <Card>
              <div className={`text-2xl font-bold ${scoreColor(data.avgScorePct)}`}>{data.avgScorePct}%</div>
              <div className="mt-1 text-xs text-slate-500">{t("anAvgScore")}</div>
            </Card>
            <Card>
              <div className={`text-2xl font-bold ${scoreColor(data.avgAttendancePct)}`}>{data.avgAttendancePct}%</div>
              <div className="mt-1 text-xs text-slate-500">{t("anAttendance")}</div>
            </Card>
            <Card>
              <div className={`text-2xl font-bold ${data.atRiskCount > 0 ? "text-red-600" : "text-emerald-600"}`}>
                {data.atRiskCount}
              </div>
              <div className="mt-1 text-xs text-slate-500">{t("anAtRisk")}</div>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <h3 className="mb-2 font-semibold text-slate-900">📋 {t("anSummary")}</h3>
              <p className="text-sm leading-relaxed text-slate-700">{data.narrative}</p>
            </Card>
            <Card>
              <h3 className="mb-2 font-semibold text-slate-900">🎯 {t("anRecommendations")}</h3>
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                {data.recommendations.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </Card>
          </div>

          {/* By course */}
          <div>
            <h3 className="mb-2 font-semibold text-slate-900">{t("anByCourse")}</h3>
            <Card className="overflow-x-auto p-0">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">{t("anCourseName")}</th>
                    <th className="px-4 py-3 font-medium">{t("anStudents")}</th>
                    <th className="px-4 py-3 font-medium">{t("anAvgScore")}</th>
                    <th className="px-4 py-3 font-medium">{t("anAttendance")}</th>
                    <th className="px-4 py-3 font-medium">{t("anAtRisk")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.courses.map((c) => (
                    <tr key={c.courseId} className="border-b border-slate-100 last:border-0">
                      <td className="px-4 py-3 font-medium text-slate-800">{c.courseName}</td>
                      <td className="px-4 py-3 text-slate-600">{c.studentCount}</td>
                      <td className={`px-4 py-3 font-semibold ${scoreColor(c.avgScorePct)}`}>{c.avgScorePct}%</td>
                      <td className={`px-4 py-3 font-semibold ${scoreColor(c.attendancePct)}`}>{c.attendancePct}%</td>
                      <td className="px-4 py-3">
                        <Badge tone={c.atRiskCount > 0 ? "red" : "green"}>{c.atRiskCount}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
