"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { canAccess } from "@/lib/rbac";
import type { Bilingual, Role, Student } from "@/lib/types";
import { Badge, Card, PageHeader } from "./shared";

interface Props {
  role: Role;
  aiOn: boolean;
  activeLearningHours: number;
  contentCount: number;
  courses: { id: string; name: Bilingual; teacher: string }[];
  students: Student[];
}

const TOOLS = [
  { href: "/ai/content", key: "navContent", desc: "contentSubtitle", icon: "📝" },
  { href: "/ai/exam", key: "navExam", desc: "examSubtitle", icon: "🧪" },
  { href: "/ai/tutor", key: "navTutor", desc: "tutorSubtitle", icon: "🎓" },
  { href: "/ai/homework", key: "navHomework", desc: "homeworkSubtitle", icon: "✅" },
  { href: "/attendance", key: "navAttendance", desc: "attendanceSubtitle", icon: "🗒️" },
  { href: "/ai/insights", key: "navInsights", desc: "insightsSubtitle", icon: "📊" },
  { href: "/ai/parent", key: "navParent", desc: "parentSubtitle", icon: "💬" },
  { href: "/ai/timetable", key: "navTimetable", desc: "timetableSubtitle", icon: "🗓️" },
  { href: "/ai/marketing", key: "navMarketing", desc: "marketingSubtitle", icon: "📣" },
  { href: "/ai/analytics", key: "navAnalytics", desc: "analyticsSubtitle", icon: "📈" },
];

export function Dashboard({ role, aiOn, activeLearningHours, contentCount, courses, students }: Props) {
  const { t, tb } = useI18n();
  const tools = TOOLS.filter((tool) => canAccess(role, tool.href));

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <PageHeader title={t("dashTitle")} subtitle={t("dashSubtitle")} />
        <Badge tone={aiOn ? "green" : "amber"}>{aiOn ? t("aiLive") : t("aiFallback")}</Badge>
      </div>

      {/* North Star + KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="col-span-2 bg-gradient-to-br from-brand-600 to-brand-800 text-white sm:col-span-1">
          <div className="text-3xl font-bold">{activeLearningHours}</div>
          <div className="mt-1 text-xs text-brand-100">{t("northStar")}</div>
        </Card>
        <Card>
          <div className="text-3xl font-bold text-slate-900">{students.length}</div>
          <div className="mt-1 text-xs text-slate-500">{t("kpiStudents")}</div>
        </Card>
        <Card>
          <div className="text-3xl font-bold text-slate-900">{courses.length}</div>
          <div className="mt-1 text-xs text-slate-500">{t("kpiCourses")}</div>
        </Card>
        <Card>
          <div className="text-3xl font-bold text-slate-900">{contentCount}</div>
          <div className="mt-1 text-xs text-slate-500">{t("kpiContent")}</div>
        </Card>
      </div>

      {/* AI tools */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <Link key={tool.href} href={tool.href}>
            <Card className="h-full transition hover:border-brand-300 hover:shadow-md">
              <div className="text-3xl">{tool.icon}</div>
              <div className="mt-3 font-semibold text-slate-900">{t(tool.key)}</div>
              <p className="mt-1 text-sm text-slate-500">{t(tool.desc)}</p>
              <div className="mt-3 text-sm font-medium text-brand-600">{t("openTool")} →</div>
            </Card>
          </Link>
        ))}
      </div>

      {/* Roster */}
      <div className="mt-6">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">{t("roster")}</h2>
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">{t("colName")}</th>
                <th className="px-4 py-3 font-medium">{t("colNickname")}</th>
                <th className="px-4 py-3 font-medium">{t("colLevel")}</th>
                <th className="px-4 py-3 font-medium">{t("colGuardian")}</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3 font-medium text-slate-800">{s.name}</td>
                  <td className="px-4 py-3 text-slate-600">{s.nickname}</td>
                  <td className="px-4 py-3">
                    <Badge tone="brand">{s.level}</Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{s.guardian}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      <div className="mt-4">
        {courses.map((c) => (
          <span key={c.id} className="mr-2 text-xs text-slate-400">
            {tb(c.name)} · {c.teacher}
          </span>
        ))}
      </div>
    </div>
  );
}
