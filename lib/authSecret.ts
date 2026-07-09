// Auth secret in a pure module (no node/fs imports) so BOTH the node-side
// authOptions (lib/auth.ts) and the edge middleware (middleware.ts) can share
// the same value — including the dev fallback that lets the app run key-free.
// Set NEXTAUTH_SECRET in the environment for production.
export const AUTH_SECRET = process.env.NEXTAUTH_SECRET || "eduos-dev-secret-change-me-in-prod";
