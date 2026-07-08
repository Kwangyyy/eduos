// Gemini (Google AI Studio) integration for EduOS. Server-side only — never
// import from a client component. Pattern lifted from AI Profit Lab's
// `lib/gemini.ts`: a structured-JSON call + a free-text chat call, both guarded
// by `aiEnabled()`. When no key is set, callers fall back to deterministic
// rule-based output so the whole app runs at ZERO cost. Add a FREE Gemini key
// (https://aistudio.google.com/app/apikey) to switch every tool to real AI.

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const API_KEY = process.env.GEMINI_API_KEY || "";

export const aiEnabled = (): boolean => API_KEY.length > 0;

export interface GeminiSchema {
  type: string;
  [k: string]: unknown;
}

// Low-level call: prompt + responseSchema -> parsed JSON object.
// Retries up to 2× on 503/429 (transient overload) with linear backoff.
export async function generateJson<T>(
  prompt: string,
  schema: GeminiSchema,
  signal?: AbortSignal,
): Promise<T> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
  const body = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: schema,
      temperature: 0.4,
      thinkingConfig: { thinkingBudget: 0 },
    },
  });

  const MAX_TRIES = 3;
  let lastErr = "";
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 1500 * attempt));
    const res = await fetch(url, {
      method: "POST",
      headers: { "x-goog-api-key": API_KEY, "Content-Type": "application/json" },
      body,
      signal,
      cache: "no-store",
    });
    if (res.status === 503 || res.status === 429) {
      lastErr = `Gemini ${res.status}`;
      continue; // retry
    }
    if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const json = await res.json();
    const text: string | undefined = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Gemini returned no content");
    return JSON.parse(text) as T;
  }
  throw new Error(`${lastErr} — model overloaded, all retries exhausted`);
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

// Free-text chat grounded in a system instruction + context block.
export async function chatWithContext(
  systemInstruction: string,
  messages: ChatMessage[],
  signal?: AbortSignal,
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "x-goog-api-key": API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      generationConfig: { temperature: 0.6, thinkingConfig: { thinkingBudget: 0 } },
    }),
    signal,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  const text: string | undefined = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned no content");
  return text.trim();
}
