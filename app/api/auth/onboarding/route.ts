import { NextRequest, NextResponse } from "next/server";
import * as z from "zod";
import { prisma } from "@/lib/prisma";
import {
  AUTH_COOKIE,
  TOKEN_MAX_AGE_SECONDS,
  getRequestToken,
  signAuthToken,
  verifyAuthToken,
} from "@/lib/auth";

const reqBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(50, "Name must be at most 50 characters"),
  // "YYYY-MM-DD", a real calendar date, not in the future, not before 1900
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must be in YYYY-MM-DD format")
    // Round-trip check rejects dates like 2000-02-31 that Date would roll over
    .refine(
      (value) => {
        const d = new Date(`${value}T00:00:00.000Z`);
        return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
      },
      "Invalid date of birth"
    )
    .transform((value) => new Date(`${value}T00:00:00.000Z`))
    .refine((d) => d.getTime() <= Date.now(), "Date of birth cannot be in the future")
    .refine((d) => d.getUTCFullYear() >= 1900, "Invalid date of birth"),
});

// ---------- POST /api/auth/onboarding ----------
// Auth: auth_token cookie (or Authorization: Bearer <token>) from verify-otp
// Body: { name, dateOfBirth: "YYYY-MM-DD" }
export async function POST(req: NextRequest) {
  try {
    const auth = await verifyAuthToken(getRequestToken(req));
    if (!auth) {
      return NextResponse.json(
        { error: "Not authenticated. Please verify your phone number." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = reqBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }
    const { name, dateOfBirth } = parsed.data;

    const existing = await prisma.user.findUnique({
      where: { mobileNumber: auth.mobileNumber },
    });
    if (existing?.isOnboarded) {
      return NextResponse.json({ error: "You are already onboarded." }, { status: 409 });
    }

    // The mobile number comes from the verified token, never from the body.
    // New users are created here; a user without onboarding is completed.
    // Email verified via Google before the User row existed (see /api/auth/google).
    let email = auth.email;
    if (email) {
      const taken = await prisma.user.findUnique({ where: { email } });
      if (taken && taken.mobileNumber !== auth.mobileNumber) email = undefined;
    }

    const user = await prisma.user.upsert({
      where: { mobileNumber: auth.mobileNumber },
      create: {
        mobileNumber: auth.mobileNumber,
        name,
        dateOfBirth,
        phoneVerified: true,
        isOnboarded: true,
        email,
      },
      update: { name, dateOfBirth, phoneVerified: true, isOnboarded: true, ...(email && { email }) },
    });

    // New users' tokens had no userId, so issue a fresh one that includes it
    const token = await signAuthToken({ mobileNumber: user.mobileNumber, userId: user.id });

    const res = NextResponse.json(
      {
        message: "Onboarding complete",
        isOnboarded: true,
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          mobileNumber: user.mobileNumber,
          dateOfBirth: user.dateOfBirth.toISOString().slice(0, 10),
          phoneVerified: user.phoneVerified,
          isOnboarded: user.isOnboarded,
        },
      },
      { status: existing ? 200 : 201 }
    );

    res.cookies.set(AUTH_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: TOKEN_MAX_AGE_SECONDS,
    });

    return res;
  } catch (error) {
    console.error("[onboarding] Error:", error);
    return NextResponse.json(
      { error: "Failed to complete onboarding. Please try again." },
      { status: 500 }
    );
  }
}
