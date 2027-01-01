import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, verifyAuthToken } from "@/lib/auth";
import { AUTH_ROUTES } from "@/lib/auth-routes";

// Optimistic gate: checks the JWT in the cookie only (no database), so it stays fast
// on every navigation and prefetch. requireUser() and the API routes re-check properly.
export async function proxy(req: NextRequest) {
  const auth = await verifyAuthToken(req.cookies.get(AUTH_COOKIE)?.value);
  const isLogin = req.nextUrl.pathname === AUTH_ROUTES.unauthenticated;

  // Phone already verified: keep the user out of /login.
  if (isLogin && auth) {
    const to = auth.onboarded ? AUTH_ROUTES.authenticated : AUTH_ROUTES.onboarding;
    return NextResponse.redirect(new URL(to, req.nextUrl));
  }

  // /onboarding and /dashboard need a verified phone.
  if (!isLogin && !auth) {
    return NextResponse.redirect(new URL(AUTH_ROUTES.unauthenticated, req.nextUrl));
  }

  // /dashboard stays closed until onboarding is complete (isOnboarded in the database,
  // carried in the token). requireUser() checks the database as well.
  // /onboarding isn't redirected the other way: its <AuthGate> does that from the database,
  // so a token that is out of date can't bounce between the two pages.
  if (auth && !auth.onboarded && req.nextUrl.pathname.startsWith(AUTH_ROUTES.authenticated)) {
    return NextResponse.redirect(new URL(AUTH_ROUTES.onboarding, req.nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/onboarding", "/dashboard/:path*"],
};
