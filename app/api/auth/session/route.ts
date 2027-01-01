import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_COOKIE,
  TOKEN_MAX_AGE_SECONDS,
  getRequestToken,
  signAuthToken,
  verifyAuthToken,
} from "@/lib/auth";
import { resolveSession } from "@/lib/session";

// ---------- GET /api/auth/session ----------
// Auth: auth_token cookie (or Authorization: Bearer <token>). Never 401s:
// a missing or expired token is reported as { status: "unauthenticated" }.
// The cookie is httpOnly, so this is how the browser learns who is signed in.
export async function GET(req: NextRequest) {
  // Outside the try: reading cookies is how Next learns this route is dynamic,
  // and that signal must not be caught.
  const token = getRequestToken(req);
  const fromCookie = token !== undefined && req.cookies.get(AUTH_COOKIE)?.value === token;
  try {
    const session = await resolveSession(token);
    const res = NextResponse.json(session, {
      status: 200,
      headers: { "Cache-Control": "private, no-store" },
    });

    // Onboarded in the database, but the cookie says otherwise (finished on another
    // device, or a token from before the flag existed): re-issue it, or proxy.ts would
    // keep sending this user from /dashboard back to /onboarding.
    if (session.status === "authenticated" && fromCookie) {
      const auth = await verifyAuthToken(token);
      if (auth && !auth.onboarded) {
        const fresh = await signAuthToken({
          mobileNumber: session.user.mobileNumber,
          userId: session.user.id,
          onboarded: true,
        });
        res.cookies.set(AUTH_COOKIE, fresh, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: TOKEN_MAX_AGE_SECONDS,
        });
      }
    }

    return res;
  } catch (error) {
    console.error("[session] Error:", error);
    return NextResponse.json(
      { error: "Failed to load session. Please try again." },
      { status: 500 }
    );
  }
}
