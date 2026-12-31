import { NextRequest, NextResponse } from "next/server";
import { getRequestToken, verifyAuthToken } from "@/lib/auth";
import {
  GOOGLE_STATE_COOKIE,
  GOOGLE_STATE_MAX_AGE_SECONDS,
  startGoogleFlow,
} from "@/lib/google";

// ---------- GET /api/auth/google ----------
// Default: links an email to the phone-verified session (auth_token cookie required).
// ?intent=login: sign in with Google without a session. Open this URL in the browser
// (top-level navigation) to redirect the user to Google's consent screen.
export async function GET(req: NextRequest) {
  try {
    const isLogin = req.nextUrl.searchParams.get("intent") === "login";
    const auth = isLogin ? null : await verifyAuthToken(getRequestToken(req));
    if (!isLogin && !auth) {
      return NextResponse.json(
        { error: "Not authenticated. Please verify your phone number." },
        { status: 401 }
      );
    }

    const { url, cookie } = await startGoogleFlow(req.nextUrl.origin, auth?.mobileNumber);
    const res = NextResponse.redirect(url);
    res.cookies.set(GOOGLE_STATE_COOKIE, cookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/auth/google",
      maxAge: GOOGLE_STATE_MAX_AGE_SECONDS,
    });
    return res;
  } catch (error) {
    console.error("[google] Error:", error);
    return NextResponse.json(
      { error: "Failed to start Google sign-in. Please try again." },
      { status: 500 }
    );
  }
}
