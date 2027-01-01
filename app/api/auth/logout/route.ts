import { NextResponse } from "next/server";
import { AUTH_COOKIE } from "@/lib/auth";
import { GOOGLE_PENDING_COOKIE } from "@/lib/google";

// ---------- POST /api/auth/logout ----------
// Clears the session cookies. Succeeds even if already signed out or expired.
// Tokens are stateless, so a Bearer client must also discard its own copy.
export async function POST() {
  const res = NextResponse.json({ message: "Logged out successfully" }, { status: 200 });
  res.cookies.set(AUTH_COOKIE, "", { path: "/", maxAge: 0 });
  // Otherwise the next phone verified in this browser would inherit the Google email.
  res.cookies.set(GOOGLE_PENDING_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
