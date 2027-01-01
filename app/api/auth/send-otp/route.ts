import { NextRequest, NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import * as z from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { normalizeIndianPhone, sendOtpViaSms } from "@/lib/apitxt";
import { GOOGLE_PENDING_COOKIE, readPendingEmail } from "@/lib/google";
import { PHONE_TAKEN_ERROR, isPhoneTakenForGoogle } from "@/lib/google-phone";

const OTP_TTL_MS = 5 * 60 * 1000; // OTP valid for 5 minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // at most one OTP per number per minute

const reqBodySchema = z.object({
  mobileNumber: z.string().trim().min(1, "Mobile number is required"),
});

/** Cryptographically secure 6-digit OTP. */
function generateOTP(): string {
  return randomInt(100000, 1000000).toString();
}

// ---------- POST /api/auth/send-otp ----------
// Body: { mobileNumber }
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

    // Signed in with Google: the number must not belong to another account. Checked
    // before sending, so no SMS goes out for a number that can't be used here.
    const googleEmail = await readPendingEmail(req.cookies.get(GOOGLE_PENDING_COOKIE)?.value);
    if (googleEmail && (await isPhoneTakenForGoogle(mobileNumber, googleEmail))) {
      return NextResponse.json({ error: PHONE_TAKEN_ERROR }, { status: 409 });
    }

    // Throttle resends for the same number
    const existing = await prisma.phoneOtp.findUnique({ where: { mobileNumber } });
    if (existing && Date.now() - existing.updatedAt.getTime() < RESEND_COOLDOWN_MS) {
      return NextResponse.json(
        { error: "Please wait a minute before requesting another OTP" },
        { status: 429 }
      );
    }

    // Fixed OTP for a dev test number so you don't spend SMS credits (never in production)
    const testPhone = process.env.TEST_PHONE;
    const isTestPhone =
      process.env.NODE_ENV !== "production" && !!testPhone && mobileNumber === testPhone;
    const otp = isTestPhone ? (process.env.TEST_OTP ?? "123456") : generateOTP();

    // Store only the hash, never the plain OTP
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    await prisma.phoneOtp.upsert({
      where: { mobileNumber },
      create: { mobileNumber, otpHash, expiresAt },
      update: { otpHash, expiresAt, attempts: 0 },
    });

    if (!isTestPhone) {
      try {
        await sendOtpViaSms(mobileNumber, otp);
      } catch (smsError) {
        // Don't leave a usable OTP behind if the SMS never went out
        await prisma.phoneOtp.delete({ where: { mobileNumber } }).catch(() => {});
        console.error("[send-otp] SMS error:", smsError);
        return NextResponse.json(
          { error: "Could not send OTP. Please try again." },
          { status: 502 }
        );
      }
    }

    return NextResponse.json({ message: "OTP sent successfully" }, { status: 200 });
  } catch (error) {
    console.error("[send-otp] Error:", error);
    return NextResponse.json(
      { error: "Failed to send OTP. Please try again." },
      { status: 500 }
    );
  }
}
