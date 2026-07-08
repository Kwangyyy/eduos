"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { LanguageToggle } from "./LanguageToggle";

const LINKS = [
  { href: "/", key: "navHome" },
  { href: "/ai/content", key: "navContent" },
  { href: "/ai/exam", key: "navExam" },
  { href: "/ai/tutor", key: "navTutor" },
  { href: "/ai/insights", key: "navInsights" },
  { href: "/ai/homework", key: "navHomework" },
  { href: "/ai/parent", key: "navParent" },
  { href: "/ai/timetable", key: "navTimetable" },
  { href: "/ai/marketing", key: "navMarketing" },
  { href: "/ai/analytics", key: "navAnalytics" },
];

// Role switcher is demo-only (no real auth in Iteration 1 — see plan roadmap).
const ROLES = ["roleTeacher", "roleStudent", "roleDirector"] as const;

export function Nav() {
  const { t } = useI18n();
  const pathname = usePathname();
  const [role, setRole] = useState<(typeof ROLES)[number]>("roleTeacher");

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">
            E
          </span>
          <span className="text-lg font-bold text-slate-900">{t("appTitle")}</span>
          <span className="hidden rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 sm:inline">
            {t("tutorEdition")}
          </span>
        </Link>

        <nav className="order-3 flex w-full gap-1 overflow-x-auto sm:order-2 sm:w-auto">
          {LINKS.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  active ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {t(l.key)}
              </Link>
            );
          })}
        </nav>

        <div className="order-2 ml-auto flex items-center gap-2 sm:order-3">
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as (typeof ROLES)[number])}
            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
            aria-label={t("roleLabel")}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {t(r)}
              </option>
            ))}
          </select>
          <LanguageToggle />
        </div>
      </div>
    </header>
  );
}
