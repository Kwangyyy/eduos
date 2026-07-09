// Pure RBAC map + helper. No node/fs imports so it is safe to use from edge
// middleware and client components alike. auth.ts, middleware.ts, Nav and the
// dashboard all share this single source of truth for who-sees-what.

import type { Role } from "./types";

// Which roles may access each route. Unlisted routes are allowed to any signed-in user.
export const ROUTE_ROLES: Record<string, Role[]> = {
  "/": ["owner", "director", "teacher", "student"],
  "/ai/tutor": ["owner", "director", "teacher", "student"],
  "/ai/content": ["owner", "director", "teacher"],
  "/ai/exam": ["owner", "director", "teacher"],
  "/ai/homework": ["owner", "director", "teacher"],
  "/ai/insights": ["owner", "director", "teacher"],
  "/attendance": ["owner", "director", "teacher"],
  "/ai/parent": ["owner", "director", "teacher"],
  "/ai/timetable": ["owner", "director"],
  "/ai/marketing": ["owner", "director"],
  "/ai/analytics": ["owner", "director"],
};

export function canAccess(role: Role | undefined, pathname: string): boolean {
  if (!role) return false;
  const allowed = ROUTE_ROLES[pathname];
  if (!allowed) return true; // route not gated
  return allowed.includes(role);
}

export const ROLE_LABEL: Record<Role, string> = {
  owner: "เจ้าของ",
  director: "ผู้อำนวยการ",
  teacher: "ครู",
  student: "นักเรียน",
};
