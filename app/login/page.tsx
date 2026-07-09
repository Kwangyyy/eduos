"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Spinner } from "@/components/shared";
import { LanguageToggle } from "@/components/LanguageToggle";

const DEMO = [
  { username: "owner", password: "owner123", labelTh: "เจ้าของ (เห็นทุกเมนู)", labelEn: "Owner (all)" },
  { username: "teacher", password: "teacher123", labelTh: "ครู", labelEn: "Teacher" },
  { username: "student", password: "student123", labelTh: "นักเรียน", labelEn: "Student" },
];

export default function LoginPage() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(u = username, p = password) {
    setLoading(true);
    setError("");
    const res = await signIn("credentials", { redirect: false, username: u, password: p });
    setLoading(false);
    if (res?.ok) router.push("/");
    else setError(t("loginError"));
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-sm flex-col justify-center">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 text-base font-bold text-white">E</span>
          <span className="text-xl font-bold text-slate-900">EduOS</span>
        </div>
        <LanguageToggle />
      </div>

      <h1 className="text-2xl font-bold text-slate-900">{t("loginTitle")}</h1>
      <p className="mt-1 text-sm text-slate-500">{t("loginSubtitle")}</p>

      <form
        onSubmit={(e) => { e.preventDefault(); submit(); }}
        className="mt-6 space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">{t("username")}</span>
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" className="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">{t("password")}</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading || !username || !password}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {loading ? (<><Spinner /> {t("signingIn")}</>) : t("signIn")}
        </button>
      </form>

      <div className="mt-5">
        <p className="mb-2 text-xs font-medium text-slate-400">{t("demoAccounts")}</p>
        <div className="grid gap-2">
          {DEMO.map((d) => (
            <button
              key={d.username}
              type="button"
              onClick={() => { setUsername(d.username); setPassword(d.password); submit(d.username, d.password); }}
              className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 transition hover:border-brand-300 hover:bg-slate-50"
            >
              <span>{lang === "th" ? d.labelTh : d.labelEn}</span>
              <span className="font-mono text-xs text-slate-400">{d.username} / {d.password}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
