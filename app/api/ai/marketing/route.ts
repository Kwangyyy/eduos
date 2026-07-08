import { NextResponse } from "next/server";
import { generateMarketing, type MarketingRequest } from "@/lib/aiMarketing";
import type { MarketingChannel, MarketingTone } from "@/lib/types";

export const dynamic = "force-dynamic";

const CHANNELS: MarketingChannel[] = ["facebook", "line", "instagram"];
const TONES: MarketingTone[] = ["professional", "friendly", "trendy"];

export async function POST(req: Request) {
  let body: Partial<MarketingRequest>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const courseName = (body.courseName ?? "").trim();
  const promotion = (body.promotion ?? "").trim();
  if (!courseName || !promotion) {
    return NextResponse.json({ error: "Missing courseName or promotion" }, { status: 400 });
  }

  const request: MarketingRequest = {
    courseName,
    promotion,
    audience: (body.audience ?? "นักเรียนทั่วไป").trim(),
    channel: CHANNELS.includes(body.channel as MarketingChannel)
      ? (body.channel as MarketingChannel)
      : "facebook",
    tone: TONES.includes(body.tone as MarketingTone) ? (body.tone as MarketingTone) : "friendly",
  };

  try {
    return NextResponse.json(await generateMarketing(request));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "generation failed" },
      { status: 500 },
    );
  }
}
