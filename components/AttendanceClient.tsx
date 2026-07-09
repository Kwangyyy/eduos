"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { AttendanceRecord, Bilingual } from "@/lib/types";
import { Badge, Card, PageHeader, Spinner } from "./shared";

type Status = AttendanceRecord["status"];

interface CourseWithStudents {
  id: string;
  name: Bilingual;
  students: { id: string; name: string; nickname: string }[];
}

const STATUSES: { value: Status; key: string; tone: string }[] = [
  { value: "present", key: "atPresent", tone: "bg-emerald-600" },
  { value: "late", key: "atLate", tone: "bg-amber-500" },
  { value: "absent", key: "atAbsent", tone: "bg-red-600" },
];

export function AttendanceClient({ courses }: { courses: CourseWithStudents[] }) {
  const { t, tb } = useI18n();
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [date, setDate] = useState("2026-07-09");
  const [marks, setMarks] = useState<Record<string, Status>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const course = courses.find((c) => c.id === courseId);

  // Load existing marks for the chosen course + date (default everyone present).
  const load = useCallback(async () => {
    if (!courseId || !date) return;
    setLoading(true);
    setError("");
    setSaved(false);
    try {
      const res = await fetch(`/api/attendance?courseId=${encodeURIComponent(courseId)}&date=${encodeURIComponent(date)}`);
      const data = res.ok ? await res.json() : { marks: {} };
      const next: Record<string, Status> = {};
      for (const s of course?.students ?? []) next[s.id] = data.marks[s.id] ?? "present";
      setMarks(next);
    } catch {
      setError(t("error"));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, date]);

  useEffect(() => {
    load();
  }, [load]);

  async function save() {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, date, marks }),
      });
      if (!res.ok) throw new Error("failed");
      setSaved(true);
    } catch {
      setError(t("error"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader title={t("attendanceTitle")} subtitle={t("attendanceSubtitle")} />

      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{t("atCourse")}</span>
            <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2">
              {courses.map((c) => (<option key={c.id} value={c.id}>{tb(c.name)}</option>))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{t("atDate")}</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2" />
          </label>
        </div>
      </Card>

      <div className="mt-4">
        {loading ? (
          <Card><div className="flex items-center gap-2 text-sm text-slate-500"><Spinner /> …</div></Card>
        ) : (
          <Card className="p-0">
            <ul className="divide-y divide-slate-100">
              {course?.students.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-sm font-medium text-slate-800">{s.name} <span className="text-slate-400">({s.nickname})</span></span>
                  <div className="flex gap-1">
                    {STATUSES.map((st) => {
                      const active = marks[s.id] === st.value;
                      return (
                        <button
                          key={st.value}
                          type="button"
                          onClick={() => { setMarks((m) => ({ ...m, [s.id]: st.value })); setSaved(false); }}
                          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                            active ? `${st.tone} text-white` : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                          }`}
                        >
                          {t(st.key)}
                        </button>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={saving || loading}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {saving ? (<><Spinner /> {t("atSaving")}</>) : t("atSave")}
        </button>
        {saved && <Badge tone="green">{t("atSaved")}</Badge>}
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>
    </div>
  );
}
