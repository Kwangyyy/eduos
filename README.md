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

## Multi-tenant + white-label (Iteration 3)

EduOS is multi-tenant: each school's data is isolated by `tenantId` and each has its own brand
palette applied at runtime (CSS variables → Tailwind `brand` colors). Seeded schools:

- `owner / owner123` → **บ้านคณิต Tutor** (blue) — sees only its own courses/students.
- `owner2 / owner123` → **Bright English Academy** (emerald) — a completely separate roster.

Other demo logins (School A): `teacher/teacher123`, `student/student123`.

## Deploying

Runs locally at zero cost on the JSON-file store. To put it online, see **[DEPLOY.md](DEPLOY.md)**
(Vercel + free Neon Postgres — only `lib/db.ts` changes).

## Roadmap

- Tenant self-signup, subdomain routing, per-tenant billing.
- Marketplace / Affiliate; mobile apps.
