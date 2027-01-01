import { NextRequest, NextResponse } from "next/server";
import { GOOGLE_PENDING_COOKIE, readPendingEmail } from "@/lib/google";

// ---------- GET /api/auth/google/pending ----------
// The Google-verified email waiting for a phone number ("Continue with Google" on
// /login), or { email: null }. The cookie is httpOnly, so the login page reads it here.
export async function GET(req: NextRequest) {
  // Outside the try, like /api/auth/session: reading cookies marks the route dynamic.
  const value = req.cookies.get(GOOGLE_PENDING_COOKIE)?.value;
  try {
    const email = await readPendingEmail(value);
    return NextResponse.json(
      { email },
      { status: 200, headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("[google-pending] Error:", error);
    return NextResponse.json(
      { error: "Failed to load Google sign-in. Please try again." },
      { status: 500 }
    );
  }
}

// ---------- DELETE /api/auth/google/pending ----------
// Drops the pending email ("Use a different account" on /login).
export async function DELETE() {
  const res = NextResponse.json({ message: "Cleared" }, { status: 200 });
  res.cookies.set(GOOGLE_PENDING_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
