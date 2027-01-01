import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  AUTH_COOKIE,
  TOKEN_MAX_AGE_SECONDS,
  getRequestToken,
  signAuthToken,
  verifyAuthToken,
} from "@/lib/auth";
import {
  GOOGLE_PENDING_COOKIE,
  GOOGLE_STATE_COOKIE,
  GOOGLE_STATE_MAX_AGE_SECONDS,
  exchangeCodeForEmail,
  readFlowCookie,
  signPendingEmail,
} from "@/lib/google";

// Where the browser lands afterwards, with ?google=success or ?google=<reason>.
const REDIRECT_PATH = "/login";

function finish(req: NextRequest, result: string, token?: string, pendingEmail?: string) {
  const res = NextResponse.redirect(new URL(`${REDIRECT_PATH}?google=${result}`, req.nextUrl.origin));
  res.cookies.set(GOOGLE_STATE_COOKIE, "", { path: "/api/auth/google", maxAge: 0 });
  if (pendingEmail) {
    res.cookies.set(GOOGLE_PENDING_COOKIE, pendingEmail, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: GOOGLE_STATE_MAX_AGE_SECONDS,
    });
  }
  if (token) {
    res.cookies.set(AUTH_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: TOKEN_MAX_AGE_SECONDS,
    });
  }
  return res;
}

// ---------- GET /api/auth/google/callback ----------
// Google redirects here with ?code&state. Saves the verified email on the user.
export async function GET(req: NextRequest) {
  try {
    const params = req.nextUrl.searchParams;
    if (params.get("error")) return finish(req, "denied");

    const flow = await readFlowCookie(req.cookies.get(GOOGLE_STATE_COOKIE)?.value);
    const code = params.get("code");
    if (!flow || !code || params.get("state") !== flow.state) {
      return finish(req, "invalid_state");
    }

    // Login mode (no phone yet): onboarded users get a session, everyone else verifies a phone first.
    if (!flow.mobileNumber) {
      const email = await exchangeCodeForEmail(code, flow, req.nextUrl.origin);
      const user = await prisma.user.findUnique({ where: { email } });
      if (user?.isOnboarded) {
        const token = await signAuthToken({
          mobileNumber: user.mobileNumber,
          userId: user.id,
          onboarded: true,
        });
        return finish(req, "onboarded", token);
      }
      return finish(req, "verify_phone", undefined, await signPendingEmail(email));
    }
    // The session must still belong to the phone that started the flow.
    const auth = await verifyAuthToken(getRequestToken(req));
    if (!auth || auth.mobileNumber !== flow.mobileNumber) {
      return finish(req, "unauthenticated");
    }

    const email = await exchangeCodeForEmail(code, flow, req.nextUrl.origin);

    const taken = await prisma.user.findUnique({ where: { email } });
    if (taken && taken.mobileNumber !== auth.mobileNumber) {
      return finish(req, "email_in_use");
    }

    const existing = await prisma.user.findUnique({
      where: { mobileNumber: auth.mobileNumber },
    });
    if (existing) {
      await prisma.user.update({ where: { id: existing.id }, data: { email } });
      return finish(req, "success");
    }

    // No User row until onboarding: carry the verified email in the token.
    const token = await signAuthToken({ mobileNumber: auth.mobileNumber, email });
    return finish(req, "success", token);
  } catch (error) {
    console.error("[google-callback] Error:", error);
    return finish(req, "failed");
  }
}
