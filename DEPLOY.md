# Deploying EduOS to Vercel (with Postgres)

EduOS runs locally for free with the JSON-file store (`lib/db.ts` → `data/eduos.json`).
That file store **cannot** run on Vercel: serverless functions have a read-only, ephemeral
filesystem, so writes are lost and shared state doesn't work. To deploy, swap the store for
**Postgres** — only `lib/db.ts` changes; every accessor in `lib/store.ts` and all 9 AI tools
stay exactly the same (that's the whole point of the `getDb()/persist()` seam).

## 1. Push to GitHub
```bash
cd "D:/AI work space/EduOS"
git remote add origin https://github.com/<you>/eduos.git
git push -u origin master
```

## 2. Create a free Postgres (Neon)
1. Sign up at https://neon.tech (free tier) and create a project.
2. Copy the connection string (looks like `postgresql://user:pass@host/db?sslmode=require`).
   In Vercel this is exposed as `POSTGRES_URL` — Vercel's own Postgres (Storage tab) also works
   and sets `POSTGRES_URL` automatically.

## 3. Create the schema
Run this once against your database (Neon SQL editor or `psql`):
```sql
create table tenants (id text primary key, slug text, name text, brand jsonb);
create table users (username text primary key, name text, role text, tenant_id text, salt text, hash text);
create table courses (id text primary key, tenant_id text, name jsonb, subject text, level text, teacher text);
create table students (id text primary key, tenant_id text, name text, nickname text, level text, guardian text);
create table enrollments (tenant_id text, student_id text, course_id text);
create table scores (tenant_id text, student_id text, course_id text, assessment text, score int, max int, date text);
create table attendance (tenant_id text, student_id text, course_id text, date text, status text);
create table generated_content (id text primary key, tenant_id text, doc jsonb);
```
Seed the two tenants/users the same way the JSON seed does (you can port the `seed()` values
from `lib/db.ts`), or write a one-off seed script.

## 4. Swap the store — replace `lib/db.ts`
Keep the **same exported surface** (`getDb()` / `persist()` and the seed types). A minimal
adapter using `@vercel/postgres` (add it: `npm i @vercel/postgres`):
```ts
// lib/db.ts (Postgres adapter — same DbDoc shape as the JSON version)
import { sql } from "@vercel/postgres";

export interface DbDoc { /* …unchanged from the JSON version… */ }

let cache: DbDoc | null = null;

export async function getDb(): Promise<DbDoc> {
  if (cache) return cache;
  const [tenants, users, courses, students, enrollments, scores, attendance, gc] = await Promise.all([
    sql`select * from tenants`, sql`select * from users`, sql`select * from courses`,
    sql`select * from students`, sql`select * from enrollments`, sql`select * from scores`,
    sql`select * from attendance`, sql`select * from generated_content`,
  ]);
  cache = mapRows(tenants, users, courses, students, enrollments, scores, attendance, gc);
  return cache;
}

// persist() becomes targeted INSERT/UPDATE per write instead of rewriting a file.
export async function persist() { /* write the changed collection back with sql`insert … on conflict …` */ }
```
Note: `lib/store.ts` accessors would become `async` (add `await getDb()`), and their callers
(`await`) — a mechanical change since they're already called from async routes/server components.
For a first deploy you can keep reads simple and only make `saveGeneratedContent` /
`upsertAttendance` write through to Postgres.

## 5. Set Vercel environment variables
Project → Settings → Environment Variables:
| Key | Value |
| --- | --- |
| `NEXTAUTH_SECRET` | output of `openssl rand -base64 32` |
| `NEXTAUTH_URL` | your deployed URL, e.g. `https://eduos.vercel.app` |
| `POSTGRES_URL` | the Neon/Vercel connection string |
| `GEMINI_API_KEY` | optional — enables real AI (free tier) |

## 6. Deploy
Import the GitHub repo in Vercel → Deploy. Vercel auto-detects Next.js. First build runs
`next build` (which must pass — run `npm run build` locally first).

## 7. Verify live
- Visit the URL → redirected to `/login`.
- Log in `owner/owner123` (School A) vs `owner2/owner123` (School B) → different data + brand color.
- Mark attendance, reload → persists (now in Postgres, not a file).

---
Everything except this deploy is already done and runs locally at zero cost.
