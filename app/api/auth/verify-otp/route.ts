import { NextRequest, NextResponse } from "next/server";
import * as z from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { normalizeIndianPhone } from "@/lib/apitxt";
import { AUTH_COOKIE, TOKEN_MAX_AGE_SECONDS, signAuthToken } from "@/lib/auth";
import { GOOGLE_PENDING_COOKIE, readPendingEmail } from "@/lib/google";
import { PHONE_TAKEN_ERROR, isPhoneTakenForGoogle } from "@/lib/google-phone";

const MAX_ATTEMPTS = 5; // wrong guesses allowed per OTP

const reqBodySchema = z.object({
  mobileNumber: z.string().trim().min(1, "Mobile number is required"),
  otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
});

// ---------- POST /api/auth/verify-otp ----------
// Body: { mobileNumber, otp }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = reqBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const mobileNumber = normalizeIndianPhone(parsed.data.mobileNumber);
    if (!mobileNumber) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit Indian mobile number" },
        { status: 400 }
      );
    }
    const { otp } = parsed.data;

    // Same rule as send-otp, for an OTP requested before "Continue with Google".
    const googleEmail = await readPendingEmail(req.cookies.get(GOOGLE_PENDING_COOKIE)?.value);
    if (googleEmail && (await isPhoneTakenForGoogle(mobileNumber, googleEmail))) {
      return NextResponse.json({ error: PHONE_TAKEN_ERROR }, { status: 409 });
    }

    const record = await prisma.phoneOtp.findUnique({ where: { mobileNumber } });
    if (!record) {
      return NextResponse.json(
        { error: "No OTP found. Please request a new one." },
        { status: 400 }
      );
    }

    if (record.expiresAt.getTime() < Date.now()) {
      await prisma.phoneOtp.delete({ where: { mobileNumber } }).catch(() => {});
      return NextResponse.json(
        { error: "OTP has expired. Please request a new one." },
        { status: 400 }
      );
    }

    // Count this attempt before comparing, atomically, so parallel guesses
    // can't get past the limit.
    const { count } = await prisma.phoneOtp.updateMany({
      where: { mobileNumber, attempts: { lt: MAX_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
    });
    if (count === 0) {
      await prisma.phoneOtp.delete({ where: { mobileNumber } }).catch(() => {});
      return NextResponse.json(
        { error: "Too many wrong attempts. Please request a new OTP." },
        { status: 429 }
      );
    }

    const isMatch = await bcrypt.compare(otp, record.otpHash);
    if (!isMatch) {
      const remaining = MAX_ATTEMPTS - (record.attempts + 1);
      return NextResponse.json(
        { error: "Invalid OTP.", attemptsRemaining: Math.max(remaining, 0) },
        { status: 400 }
      );
    }

    // Save the verified number right away, without waiting for onboarding. New users get
    // a row with just the number (and the Google email, if it isn't another account's);
    // onboarding fills in the rest.
    let email = googleEmail ?? undefined;
    if (email) {
      const taken = await prisma.user.findUnique({ where: { email }, select: { mobileNumber: true } });
      if (taken && taken.mobileNumber !== mobileNumber) email = undefined;
    }
    const user = await prisma.user.upsert({
      where: { mobileNumber },
      create: { mobileNumber, phoneVerified: true, email },
      update: { phoneVerified: true },
    });

    // Email verified earlier via "Continue with Google" rides along for onboarding.
    const token = await signAuthToken({
      mobileNumber,
      userId: user.id,
      email: googleEmail ?? undefined,
      onboarded: user.isOnboarded,
    });

    // OTP is single-use. Deleted only after the user is saved and the token is signed,
    // so a failure above leaves the code valid for a retry.
    await prisma.phoneOtp.delete({ where: { mobileNumber } }).catch(() => {});

    const res = NextResponse.json(
      {
        message: "Phone verified successfully",
        // false for new users and users who haven't finished onboarding
        isOnboarded: user.isOnboarded,
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          mobileNumber: user.mobileNumber,
          phoneVerified: user.phoneVerified,
          isOnboarded: user.isOnboarded,
        },
      },
      { status: 200 }
    );

    res.cookies.set(GOOGLE_PENDING_COOKIE, "", { path: "/", maxAge: 0 });
    res.cookies.set(AUTH_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: TOKEN_MAX_AGE_SECONDS,
    });

    return res;
  } catch (error) {
    console.error("[verify-otp] Error:", error);
    return NextResponse.json(
      { error: "Failed to verify OTP. Please try again." },
      { status: 500 }
    );
  }
}
