import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE, verifyAuthToken } from "@/lib/auth";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { prisma } from "@/lib/prisma";

/** The profile fields the client is allowed to see. */
export type SessionUser = {
  id: string;
  name: string;
  email: string | null;
  mobileNumber: string;
  /** "YYYY-MM-DD" */
  dateOfBirth: string;
  phoneVerified: boolean;
  isOnboarded: boolean;
};

export type Session =
  /** No token, or it is invalid or expired. */
  | { status: "unauthenticated" }
  /**
   * Phone verified (see verify-otp), but /api/auth/onboarding hasn't completed yet.
   * `name` is what an earlier, unfinished onboarding already saved.
   */
  | { status: "onboarding"; mobileNumber: string; email: string | null; name: string | null }
  | { status: "authenticated"; user: SessionUser };

const UNAUTHENTICATED: Session = { status: "unauthenticated" };

/**
 * Resolves a session from a raw auth token. Shared by Server Components (via
 * getSession) and GET /api/auth/session, which also accepts a Bearer token.
 */
export async function resolveSession(token: string | undefined): Promise<Session> {
  const auth = await verifyAuthToken(token);
  if (!auth) return UNAUTHENTICATED;

  // Looked up by the verified number: tokens issued before onboarding carry no userId.
  const user = await prisma.user.findUnique({
    where: { mobileNumber: auth.mobileNumber },
    select: {
      id: true,
      name: true,
      email: true,
      mobileNumber: true,
      dateOfBirth: true,
      phoneVerified: true,
      isOnboarded: true,
    },
  });

  // The row exists from verify-otp on; name and dateOfBirth are set during onboarding.
  if (!user?.isOnboarded || !user.name || !user.dateOfBirth) {
    return {
      status: "onboarding",
      mobileNumber: auth.mobileNumber,
      email: user?.email ?? auth.email ?? null,
      name: user?.name ?? null,
    };
  }

  return {
    status: "authenticated",
    user: { ...user, name: user.name, dateOfBirth: user.dateOfBirth.toISOString().slice(0, 10) },
  };
}

/**
 * Session for the current request, read from the auth cookie. Wrapped in `cache`
 * so layouts and pages share one query per request.
 * Reads cookies, so anything awaiting it must sit behind a <Suspense> boundary.
 */
export const getSession = cache(async (): Promise<Session> => {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  return resolveSession(token);
});

/** Returns the signed-in, onboarded user, or redirects to /login or /onboarding. */
export async function requireUser(): Promise<SessionUser> {
  const session = await getSession();
  if (session.status !== "authenticated") redirect(AUTH_ROUTES[session.status]);
  return session.user;
}
