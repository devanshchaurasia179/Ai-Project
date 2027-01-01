import { prisma } from "@/lib/prisma";

// Kept out of lib/google.ts so the OAuth helpers don't pull in the database client.

export const PHONE_TAKEN_ERROR = "An account with this mobile number already exists.";

/**
 * True if the number belongs to an account other than the pending Google email's.
 * After "Continue with Google" a phone number may only start a new account.
 */
export async function isPhoneTakenForGoogle(mobileNumber: string, email: string): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { mobileNumber }, select: { email: true } });
  return !!user && user.email !== email;
}
