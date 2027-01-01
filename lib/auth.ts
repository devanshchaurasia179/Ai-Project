import { SignJWT, jwtVerify } from "jose";

export const AUTH_COOKIE = "auth_token";
export const TOKEN_MAX_AGE_SECONDS = 30 * 24 * 60 * 60; // 1 month (30 days)

export type AuthTokenPayload = {
  /** Verified mobile number (10-digit national form). */
  mobileNumber: string;
  /** User id; absent until the user has completed registration. */
  userId?: string;
  /** Google-verified email, held until the User record exists. */
  email?: string;
  /**
   * True once onboarding is complete. Lets proxy.ts keep /dashboard closed without a
   * database query. Missing (older tokens) counts as false; GET /api/auth/session
   * re-issues the token when the database says otherwise.
   */
  onboarded?: boolean;
};

function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set.");
  return new TextEncoder().encode(secret);
}

export async function signAuthToken(payload: AuthTokenPayload): Promise<string> {
  const jwt = new SignJWT({
    mobileNumber: payload.mobileNumber,
    ...(payload.email && { email: payload.email }),
    ...(payload.onboarded && { onboarded: true }),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${TOKEN_MAX_AGE_SECONDS}s`);
  if (payload.userId) jwt.setSubject(payload.userId);
  return jwt.sign(getSecret());
}

/**
 * Reads the token from the auth cookie, or from an `Authorization: Bearer`
 * header for clients that don't use cookies.
 */
export function getRequestToken(req: {
  cookies: { get(name: string): { value: string } | undefined };
  headers: Headers;
}): string | undefined {
  const fromCookie = req.cookies.get(AUTH_COOKIE)?.value;
  if (fromCookie) return fromCookie;
  const header = req.headers.get("authorization");
  return header?.startsWith("Bearer ") ? header.slice(7).trim() : undefined;
}

/** Returns the payload, or null if the token is missing, invalid or expired. */
export async function verifyAuthToken(
  token: string | undefined
): Promise<AuthTokenPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });
    if (typeof payload.mobileNumber !== "string") return null;
    return {
      mobileNumber: payload.mobileNumber,
      userId: payload.sub,
      email: typeof payload.email === "string" ? payload.email : undefined,
      onboarded: payload.onboarded === true,
    };
  } catch {
    return null;
  }
}
