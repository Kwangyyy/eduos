"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { Timetable } from "@/lib/types";
import { Badge, Card, PageHeader, Spinner } from "@/components/shared";

const ALL_DAYS = ["จันทร์", "อังคาร", "พุธ", "พฤหัส", "ศุกร์", "เสาร์", "อาทิตย์"];
const DEFAULT_DAYS = ["จันทร์", "พุธ", "ศุกร์", "เสาร์"];
const DEFAULT_SLOTS = "17:00–18:30, 18:30–20:00";

// Distinct background per course so the grid reads at a glance.
const COURSE_TINTS = ["bg-brand-50 text-brand-800", "bg-emerald-50 text-emerald-800", "bg-amber-50 text-amber-800", "bg-purple-50 text-purple-800"];

export default function TimetablePage() {
  const { t } = useI18n();
  const [sessions, setSessions] = useState(2);
  const [days, setDays] = useState<string[]>(DEFAULT_DAYS);
  const [slotsText, setSlotsText] = useState(DEFAULT_SLOTS);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<Timetable | null>(null);
  const [error, setError] = useState("");

  const build = useCallback(async () => {
    setLoading(true);
    setError("");
    const slots = slotsText.split(",").map((s) => s.trim()).filter(Boolean);
    try {
      const res = await fetch("/api/ai/timetable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionsPerWeek: sessions, days, slots }),
      });
      if (!res.ok) throw new Error("failed");
      setData(await res.json());
    } catch {
      setError(t("error"));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessions, days, slotsText, t]);

  // Build once on mount with defaults.
  useEffect(() => {
    build();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleDay = (d: string) =>
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));

  // Course -> tint index, assigned in first-seen order.
  const tintOf = (() => {
    const map = new Map<string, number>();
    return (courseId?: string) => {
      if (!courseId) return -1;
      if (!map.has(courseId)) map.set(courseId, map.size % COURSE_TINTS.length);
      return map.get(courseId)!;
    };
  })();

  const cellAt = (day: string, slot: string) =>
    data?.cells.find((c) => c.day === day && c.slot === slot);

  return (
    <div>
      <PageHeader title={t("timetableTitle")} subtitle={t("timetableSubtitle")} />

      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{t("fSessionsPerWeek")}</span>
            <input type="number" min={1} max={5} value={sessions} onChange={(e) => setSessions(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{t("fSlots")}</span>
            <input value={slotsText} onChange={(e) => setSlotsText(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <div className="block text-sm sm:col-span-2">
            <span className="mb-1 block font-medium text-slate-700">{t("fDays")}</span>
            <div className="flex flex-wrap gap-2">
              {ALL_DAYS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(d)}
                  className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                    days.includes(d)
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={build}
          disabled={loading || days.length === 0}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {loading ? (<><Spinner /> {t("building")}</>) : t("buildTimetable")}
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </Card>

      {data && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={data.source === "ai" ? "green" : "amber"}>
              {data.source === "ai" ? t("aiLive") : t("aiFallback")}
            </Badge>
            <Badge tone={data.unplaced > 0 ? "red" : "green"}>
              {data.unplaced > 0 ? `${t("ttFree")} · unplaced ${data.unplaced}` : "✓ OK"}
            </Badge>
          </div>

          <Card className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-center text-sm">
              <thead>
                <tr>
                  <th className="border-b border-slate-200 p-2 text-left text-xs font-medium uppercase text-slate-400">{t("fSlots")}</th>
                  {data.days.map((d) => (
                    <th key={d} className="border-b border-slate-200 p-2 text-xs font-semibold text-slate-700">{d}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.slots.map((slot) => (
                  <tr key={slot}>
                    <td className="border-b border-slate-100 p-2 text-left text-xs font-medium text-slate-500 whitespace-nowrap">{slot}</td>
                    {data.days.map((day) => {
                      const cell = cellAt(day, slot);
                      const tint = tintOf(cell?.courseId);
                      return (
                        <td key={day} className="border-b border-slate-100 p-1.5">
                          {cell?.courseName ? (
                            <div className={`rounded-lg px-2 py-2 text-xs font-medium leading-tight ${COURSE_TINTS[tint] ?? "bg-slate-100"}`}>
                              <div>{cell.courseName}</div>
                              <div className="mt-0.5 opacity-70">{cell.teacher}</div>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-300">{t("ttFree")}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <h3 className="mb-2 font-semibold text-slate-900">📋 {t("ttSummary")}</h3>
              <p className="text-sm text-slate-700">{data.summary}</p>
            </Card>
            <Card>
              <h3 className="mb-2 font-semibold text-slate-900">📝 {t("ttNotes")}</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
                {data.notes.map((n, i) => (<li key={i}>{n}</li>))}
              </ul>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
