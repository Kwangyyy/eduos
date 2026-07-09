// next-auth (Credentials) config for EduOS. Zero-cost, fully offline: validates
// against seeded users in the JSON db (lib/db.ts) with scrypt password checks.
// Roles ride on the JWT/session so RBAC (lib/rbac.ts) works everywhere.

import { scryptSync, timingSafeEqual } from "node:crypto";
import { getServerSession, type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { AUTH_SECRET } from "./authSecret";
import { findUser, getTenant } from "./store";
import type { Role, Tenant, User } from "./types";

export { AUTH_SECRET };

function verifyPassword(user: User, password: string): boolean {
  const attempt = scryptSync(password, user.salt, 64);
  const stored = Buffer.from(user.hash, "hex");
  return stored.length === attempt.length && timingSafeEqual(stored, attempt);
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "EduOS",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) return null;
        const user = await findUser(credentials.username);
        if (!user || !verifyPassword(user, credentials.password)) return null;
        return { id: user.username, name: user.name, role: user.role, tenantId: user.tenantId } as {
          id: string;
          name: string;
          role: Role;
          tenantId: string;
        };
      },
    }),
  ],
  session: { strategy: "jwt" },
  secret: AUTH_SECRET,
  pages: { signIn: "/login" },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as { role?: Role }).role;
        token.tenantId = (user as { tenantId?: string }).tenantId;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const tenantId = (token.tenantId as string) ?? "";
        (session.user as { role?: Role }).role = (token.role as Role) ?? "student";
        (session.user as { tenantId?: string }).tenantId = tenantId;
        (session.user as { tenant?: Tenant }).tenant = await getTenant(tenantId);
      }
      return session;
    },
  },
};

// Server helper: the signed-in user's tenant + role (for routes / server pages).
export async function currentActor(): Promise<{ tenantId: string; role: Role } | null> {
  const session = await getServerSession(authOptions);
  const u = session?.user as { tenantId?: string; role?: Role } | undefined;
  if (!u?.tenantId || !u?.role) return null;
  return { tenantId: u.tenantId, role: u.role };
}
