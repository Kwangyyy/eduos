// AI Marketing Generator (PRD Module 25). Turns a promotion brief into ready-to-
// post ad copy for a tutoring school across FB / LINE / IG. Template fallback runs
// with no Gemini key, so it works at zero cost like the other AI tools.

import { aiEnabled, generateJson, type GeminiSchema } from "./ai";
import type { MarketingChannel, MarketingResult, MarketingTone } from "./types";

export interface MarketingRequest {
  courseName: string;      // e.g. "คอร์สคณิต ม.3 เทอม 1"
  promotion: string;       // e.g. "ลด 20% สมัครก่อนสิ้นเดือน"
  audience: string;        // e.g. "นักเรียน ม.ต้น ที่อยากปูพื้นแน่น"
  channel: MarketingChannel;
  tone: MarketingTone;
}

const CHANNEL_TH: Record<MarketingChannel, string> = {
  facebook: "Facebook",
  line: "LINE Official",
  instagram: "Instagram",
};

const TONE_TH: Record<MarketingTone, string> = {
  professional: "ทางการ น่าเชื่อถือ",
  friendly: "เป็นกันเอง อบอุ่น",
  trendy: "วัยรุ่น สนุก ทันสมัย",
};

const SCHEMA: GeminiSchema = {
  type: "OBJECT",
  properties: {
    headlines: { type: "ARRAY", items: { type: "STRING" } },
    caption: { type: "STRING" },
    hashtags: { type: "ARRAY", items: { type: "STRING" } },
    lineBroadcast: { type: "STRING" },
    callToAction: { type: "STRING" },
  },
  required: ["headlines", "caption", "hashtags", "lineBroadcast", "callToAction"],
};

// ── Deterministic template fallback (no key needed) ─────────────────────────
function templateMarketing(req: MarketingRequest): MarketingResult {
  return {
    source: "template",
    channel: req.channel,
    headlines: [
      `📢 ${req.courseName} — ${req.promotion}`,
      `เปิดรับสมัครแล้ว! ${req.courseName} รับจำนวนจำกัด`,
      `อยากเก่งขึ้น? มาเริ่มที่ ${req.courseName} กับเรา`,
    ],
    caption:
      `${req.courseName} เหมาะสำหรับ${req.audience} 🎯\n\n` +
      `โปรพิเศษ: ${req.promotion}\n` +
      `เรียนกับติวเตอร์ตัวจริง เนื้อหาแน่น ติดตามผลรายบุคคล\n` +
      `สมัครวันนี้ รับสิทธิ์ก่อนใคร!\n\n` +
      `(นี่คือแม่แบบอัตโนมัติ — ตั้งค่า GEMINI_API_KEY ฟรีเพื่อให้ AI เขียนแคปชั่นเต็มรูปแบบ)`,
    hashtags: ["#กวดวิชา", "#ติวเตอร์", "#เรียนพิเศษ", "#EduOS", "#สมัครเรียน"],
    lineBroadcast:
      `🔔 ${req.courseName}: ${req.promotion} — ทักแชทเพื่อจองที่นั่งเลย!`,
    callToAction: "ทักแชท / โทรสมัครได้เลยวันนี้",
  };
}

// ── AI path ─────────────────────────────────────────────────────────────────
export async function generateMarketing(req: MarketingRequest): Promise<MarketingResult> {
  if (!aiEnabled()) return templateMarketing(req);

  const prompt = `คุณเป็นนักการตลาดของโรงเรียนกวดวิชาไทย เขียนคอนเทนต์โฆษณาสำหรับลงช่องทาง ${CHANNEL_TH[req.channel]}
โทนภาษา: ${TONE_TH[req.tone]}

รายละเอียด:
- คอร์ส: ${req.courseName}
- โปรโมชั่น: ${req.promotion}
- กลุ่มเป้าหมาย: ${req.audience}

สร้าง (ภาษาไทยทั้งหมด):
- headlines: พาดหัวโฆษณา 3 แบบให้เลือก สั้น กระตุ้นให้อยากคลิก
- caption: แคปชั่นโพสต์หลัก 3-5 บรรทัด มี emoji พอเหมาะ เน้นประโยชน์ที่ผู้เรียนจะได้และโปรโมชั่น
- hashtags: แฮชแท็ก 5-7 อัน ที่คนไทยค้นหาจริง
- lineBroadcast: ข้อความสั้นสไตล์ LINE broadcast 1-2 ประโยค กระตุ้นให้ทักแชท
- callToAction: ประโยคปิดการขายให้รีบสมัคร

กติกา:
- ห้ามสัญญาผลลัพธ์เกินจริง (เช่น "การันตีเข้ามหาลัย")
- ให้เหมาะกับ${req.audience} และช่องทาง ${CHANNEL_TH[req.channel]}`;

  try {
    const raw = await generateJson<Omit<MarketingResult, "source" | "channel">>(prompt, SCHEMA);
    const headlines = (raw.headlines ?? []).slice(0, 3).filter(Boolean);
    if (headlines.length === 0 || !raw.caption) return templateMarketing(req);
    return {
      source: "ai",
      channel: req.channel,
      headlines,
      caption: raw.caption,
      hashtags: (raw.hashtags ?? []).slice(0, 8),
      lineBroadcast: raw.lineBroadcast ?? "",
      callToAction: raw.callToAction ?? "",
    };
  } catch {
    return templateMarketing(req);
  }
}
