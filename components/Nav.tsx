"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useI18n } from "@/lib/i18n";
import { canAccess, ROLE_LABEL } from "@/lib/rbac";
import type { Role, Tenant } from "@/lib/types";
import { LanguageToggle } from "./LanguageToggle";

const LINKS = [
  { href: "/", key: "navHome" },
  { href: "/ai/content", key: "navContent" },
  { href: "/ai/exam", key: "navExam" },
  { href: "/ai/tutor", key: "navTutor" },
  { href: "/ai/homework", key: "navHomework" },
  { href: "/attendance", key: "navAttendance" },
  { href: "/ai/insights", key: "navInsights" },
  { href: "/ai/parent", key: "navParent" },
  { href: "/ai/timetable", key: "navTimetable" },
  { href: "/ai/marketing", key: "navMarketing" },
  { href: "/ai/analytics", key: "navAnalytics" },
];

export function Nav() {
  const { t } = useI18n();
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const user = session?.user as { role?: Role; tenant?: Tenant } | undefined;
  const role = user?.role;
  const tenant = user?.tenant;
  const wordmark = tenant?.name ?? t("appTitle");
  const initial = (tenant?.name ?? "E").trim().charAt(0).toUpperCase();

  const Brand = (
    <Link href="/" className="flex items-center gap-2">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">{initial}</span>
      <span className="text-lg font-bold text-slate-900">{wordmark}</span>
      <span className="hidden rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 sm:inline">
        {tenant ? "EduOS" : t("tutorEdition")}
      </span>
    </Link>
  );

  // On the login screen / before auth, show only brand + language toggle.
  if (status !== "authenticated" || !role) {
    return (
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          {Brand}
          <LanguageToggle />
        </div>
      </header>
    );
  }

  const links = LINKS.filter((l) => canAccess(role, l.href));

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        {Brand}

        <nav className="order-3 flex w-full gap-1 overflow-x-auto sm:order-2 sm:w-auto">
          {links.map((l) => {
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

        <div className="order-2 ml-auto flex items-center gap-3 sm:order-3">
          <div className="hidden text-right sm:block">
            <div className="text-xs font-medium text-slate-700">{session?.user?.name}</div>
            <div className="text-[11px] text-slate-400">{ROLE_LABEL[role]}</div>
          </div>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
          >
            {t("signOut")}
          </button>
          <LanguageToggle />
        </div>
      </div>
    </header>
  );
}
