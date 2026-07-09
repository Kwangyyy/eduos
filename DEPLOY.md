# Deploying EduOS to Vercel + Neon Postgres

The Postgres backend is **already implemented**. `lib/db.ts` picks the backend from the
environment automatically:

- **No `POSTGRES_URL`** → local JSON file (`data/eduos.json`) — zero-cost dev, nothing to set up.
- **`POSTGRES_URL` set** → Postgres. On the first request it **auto-creates the tables and seeds
  the two demo schools** (no manual SQL, no seed script). After that, all writes (attendance,
  generated content) persist to Postgres.

So deploying is mostly clicking through Vercel + pasting one connection string.

`npm run build` must pass locally first (it does). `scripts/schema.sql` is included only as a
reference — you don't need to run it; the app creates the tables itself.

---

## Step 1 — Push to GitHub  *(you)*
1. github.com → **New repository** → name `eduos` → **Private** → don't add a README → **Create**.
2. Copy the repo URL, then in your terminal:
```bash
cd "D:/AI work space/EduOS"
git remote add origin https://github.com/<you>/eduos.git
git push -u origin master
```

## Step 2 — Create a free Neon Postgres  *(you)*
1. neon.tech → sign up → **New Project** → name `eduos` → Create.
2. On the project dashboard copy the **connection string**
   (`postgresql://user:pass@host/db?sslmode=require`). Keep it for Step 3.
   *(Vercel's own Postgres from the Storage tab also works — it sets `POSTGRES_URL` for you and you
   can skip pasting it.)*

## Step 3 — Import to Vercel + set env vars  *(you)*
1. vercel.com → **Add New… → Project** → pick the `eduos` repo → **Import**.
   Framework autodetects **Next.js** — leave build settings default.
2. Open **Environment Variables** and add:

| Name | Value |
| --- | --- |
| `POSTGRES_URL` | the Neon connection string from Step 2 |
| `NEXTAUTH_SECRET` | run `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` and paste |
| `NEXTAUTH_URL` | your URL, e.g. `https://eduos.vercel.app` (you can fix this after the first deploy) |
| `GEMINI_API_KEY` | *(optional)* a free key → turns all AI tools from fallback to real AI |

3. Click **Deploy** (~2 min) → you get `https://eduos-xxxx.vercel.app`.
4. If you guessed `NEXTAUTH_URL` wrong, edit it to the real URL → **Redeploy** (⋯ menu).

## Step 4 — Verify live  *(you)*
- Open the URL → redirected to `/login`.
- Log in `owner / owner123` (School A, blue) vs `owner2 / owner123` (School B, emerald) → different
  data + different brand color.
- Go to **เช็กชื่อ (Attendance)** as `owner`, mark a student absent, **Save**, reload → it persists
  (now in Postgres). Open **AI Insights / Analytics** → the change is reflected.

That's it — you now have a real, shareable link with durable multi-tenant data.

---

### Notes
- First request after a cold deploy is a little slower (it creates tables + seeds). Subsequent
  requests are fast.
- To reset the demo data, drop the tables in Neon (or `truncate` them) — the app reseeds on the
  next request.
- Local dev is unaffected: without `POSTGRES_URL` it keeps using the JSON file, free.
- The seed passwords are demo-only — change them (edit `lib/seedData.ts`) before real use.
