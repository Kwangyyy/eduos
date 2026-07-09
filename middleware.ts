import { NextResponse } from "next/server";
import { withAuth } from "next-auth/middleware";
import { AUTH_SECRET } from "@/lib/authSecret";
import { canAccess } from "@/lib/rbac";
import type { Role } from "@/lib/types";

// Protects all pages: unauthenticated → /login; authenticated but role not
// allowed for the path → redirect home. API routes are excluded here and guarded
// in-route (getServerSession) so fetch() calls get JSON, not a redirect.
export default withAuth(
  function middleware(req) {
    const role = req.nextauth.token?.role as Role | undefined;
    if (!canAccess(role, req.nextUrl.pathname)) {
      return NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  },
  {
    secret: AUTH_SECRET,
    callbacks: { authorized: ({ token }) => !!token },
    pages: { signIn: "/login" },
  },
);

export const config = {
  matcher: ["/((?!api|login|_next/static|_next/image|favicon.ico).*)"],
};
