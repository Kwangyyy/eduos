"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { MarketingChannel, MarketingResult, MarketingTone } from "@/lib/types";
import { Badge, Card, PageHeader, Spinner } from "@/components/shared";

const CHANNELS: { value: MarketingChannel; label: string }[] = [
  { value: "facebook", label: "Facebook" },
  { value: "line", label: "LINE" },
  { value: "instagram", label: "Instagram" },
];
const TONES: { value: MarketingTone; key: string }[] = [
  { value: "professional", key: "toneProfessional" },
  { value: "friendly", key: "toneFriendly" },
  { value: "trendy", key: "toneTrendy" },
];

function CopyBtn({ text }: { text: string }) {
  const { t } = useI18n();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          /* clipboard blocked — ignore */
        }
      }}
      className="text-xs font-medium text-brand-600 hover:underline"
    >
      {done ? t("copied") : t("copy")}
    </button>
  );
}

export default function MarketingPage() {
  const { t } = useI18n();
  const [courseName, setCourseName] = useState("คอร์สคณิต ม.3 เทอม 1");
  const [promotion, setPromotion] = useState("ลด 20% สมัครก่อนสิ้นเดือน");
  const [audience, setAudience] = useState("นักเรียน ม.ต้นที่อยากปูพื้นแน่น");
  const [channel, setChannel] = useState<MarketingChannel>("facebook");
  const [tone, setTone] = useState<MarketingTone>("friendly");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MarketingResult | null>(null);
  const [error, setError] = useState("");

  async function generate() {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/ai/marketing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseName, promotion, audience, channel, tone }),
      });
      if (!res.ok) throw new Error("failed");
      setResult(await res.json());
    } catch {
      setError(t("error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader title={t("marketingTitle")} subtitle={t("marketingSubtitle")} />

      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm sm:col-span-2">
            <span className="mb-1 block font-medium text-slate-700">{t("fCourseName")}</span>
            <input
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              placeholder={t("courseNamePlaceholder")}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{t("fPromotion")}</span>
            <input
              value={promotion}
              onChange={(e) => setPromotion(e.target.value)}
              placeholder={t("promotionPlaceholder")}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{t("fAudience")}</span>
            <input
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder={t("audiencePlaceholder")}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{t("fChannel")}</span>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as MarketingChannel)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              {CHANNELS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{t("fTone")}</span>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as MarketingTone)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              {TONES.map((tn) => (
                <option key={tn.value} value={tn.value}>
                  {t(tn.key)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={generate}
          disabled={loading || !courseName.trim() || !promotion.trim()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Spinner /> {t("generating")}
            </>
          ) : (
            t("generate")
          )}
        </button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </Card>

      {result && (
        <div className="mt-6 space-y-4">
          <Badge tone={result.source === "ai" ? "green" : "amber"}>
            {result.source === "ai" ? t("aiLive") : t("aiFallback")}
          </Badge>

          <Card>
            <h3 className="mb-2 font-semibold text-slate-900">📰 {t("mkHeadlines")}</h3>
            <ul className="space-y-2 text-sm">
              {result.headlines.map((h, i) => (
                <li key={i} className="flex items-start justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2">
                  <span className="text-slate-800">{h}</span>
                  <CopyBtn text={h} />
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">✏️ {t("mkCaption")}</h3>
              <CopyBtn text={result.caption} />
            </div>
            <p className="whitespace-pre-wrap text-sm text-slate-700">{result.caption}</p>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <h3 className="mb-2 font-semibold text-slate-900"># {t("mkHashtags")}</h3>
              <div className="flex flex-wrap gap-1">
                {result.hashtags.map((h, i) => (
                  <span key={i} className="rounded-md bg-brand-50 px-2 py-0.5 text-xs text-brand-700">
                    {h}
                  </span>
                ))}
              </div>
            </Card>
            <Card>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">💬 {t("mkLine")}</h3>
                <CopyBtn text={result.lineBroadcast} />
              </div>
              <p className="text-sm text-slate-700">{result.lineBroadcast}</p>
            </Card>
          </div>

          <Card className="bg-brand-50">
            <h3 className="mb-1 text-sm font-medium text-brand-700">🎯 {t("mkCta")}</h3>
            <p className="font-medium text-slate-800">{result.callToAction}</p>
          </Card>
        </div>
      )}
    </div>
  );
}
