-- EduOS Postgres schema. Run once against your Neon/Vercel Postgres
-- (Neon SQL editor or psql) before `npm run seed:pg`.

create table if not exists tenants (
  id text primary key,
  slug text,
  name text,
  brand jsonb
);

create table if not exists users (
  username text primary key,
  name text,
  role text,
  tenant_id text,
  salt text,
  hash text
);

create table if not exists courses (
  id text primary key,
  tenant_id text,
  name jsonb,
  subject text,
  level text,
  teacher text
);

create table if not exists students (
  id text primary key,
  tenant_id text,
  name text,
  nickname text,
  level text,
  guardian text
);

create table if not exists enrollments (
  tenant_id text,
  student_id text,
  course_id text
);

create table if not exists scores (
  tenant_id text,
  student_id text,
  course_id text,
  assessment text,
  score int,
  max int,
  date text
);

create table if not exists attendance (
  tenant_id text,
  student_id text,
  course_id text,
  date text,
  status text
);

create table if not exists generated_content (
  id text primary key,
  tenant_id text,
  doc jsonb
);

create index if not exists idx_courses_tenant on courses (tenant_id);
create index if not exists idx_students_tenant on students (tenant_id);
create index if not exists idx_scores_tenant_course on scores (tenant_id, course_id);
create index if not exists idx_attendance_tenant_course on attendance (tenant_id, course_id);
