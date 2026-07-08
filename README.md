# EduOS — Tutor Edition (AI-First MVP)

The operating system for education businesses. This is **Iteration 1**: a runnable,
zero-cost demo for tutoring schools (โรงเรียนกวดวิชา) built on the *EduOS Product
Constitution v1.0*, focused on the AI modules.

## What's inside

Three working AI tools over a seeded classroom, TH/EN UI:

| Tool | Route | PRD Module |
| --- | --- | --- |
| **AI Content Generator** — lesson plan + MCQ quiz + worksheet | `/ai/content` | 23 |
| **AI Tutor** — Socratic, Thai-first study chat | `/ai/tutor` | 21 |
| **AI Learning Insights** — scores/attendance → at-risk flags + parent summaries | `/ai/insights` | 24 |

## Zero-cost by design

Everything runs with `npm run dev` and **no API key, no database**:

- **Data** lives in an in-memory seed store (`lib/store.ts`) — 8 students, 2 courses,
  scores & attendance. (Swappable for Postgres later; see roadmap.)
- **AI** uses a rule-based / template fallback when no key is set, so every tool works
  offline for free. Add a **free** Gemini key to upgrade to real AI — no code change:

```bash
cp .env.example .env.local
# get a free key at https://aistudio.google.com/app/apikey
# then set GEMINI_API_KEY=... in .env.local
```

The home dashboard and each tool show an **"AI live" / "Fallback mode"** badge so you
always know which path produced the output.

## Run

```bash
npm install
npm run dev      # http://localhost:3200
```

## Stack

Next.js 14 (App Router) · TypeScript · Tailwind CSS · Gemini (optional, free tier).
Conventions mirror the sibling *AI Profit Lab* project.

## Roadmap (next iterations)

- **Iter 2**: `next-auth` + RBAC permission matrix; swap store → `@vercel/postgres`;
  Attendance / Timetable / Enrollment / Payment modules.
- **Iter 3**: multi-tenant isolation + white-label theming; Marketplace / Affiliate; mobile.
