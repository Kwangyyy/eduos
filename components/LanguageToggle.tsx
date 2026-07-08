"use client";

import { useI18n } from "@/lib/i18n";

export function LanguageToggle() {
  const { lang, setLang } = useI18n();
  return (
    <div className="inline-flex overflow-hidden rounded-full border border-slate-300 text-xs font-medium">
      <button
        type="button"
        onClick={() => setLang("th")}
        className={`px-3 py-1 transition ${lang === "th" ? "bg-brand-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}
      >
        ไทย
      </button>
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`px-3 py-1 transition ${lang === "en" ? "bg-brand-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}
      >
        EN
      </button>
    </div>
  );
}
