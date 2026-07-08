"use client";

import { useI18n } from "@/lib/i18n";

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="mx-auto max-w-6xl px-4 py-8 text-center text-xs text-slate-400">
      {t("footer")}
    </footer>
  );
}
