import { createHash, randomBytes } from "crypto";
import { SignJWT, createRemoteJWKSet, jwtVerify } from "jose";

export const GOOGLE_STATE_COOKIE = "google_oauth";
export const GOOGLE_STATE_MAX_AGE_SECONDS = 10 * 60;
/** Holds a Google-verified email until the user has verified a phone number. */
export const GOOGLE_PENDING_COOKIE = "google_pending";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
const jwks = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set.`);
  return value;
}

function secret(): Uint8Array {
  return new TextEncoder().encode(env("JWT_SECRET"));
}

/** Must exactly match an "Authorized redirect URI" in the Google console. */
export function getRedirectUri(origin: string): string {
  const base = process.env.APP_URL?.replace(/\/$/, "") ?? origin;
  return `${base}/api/auth/google/callback`;
}

const b64url = (buf: Buffer) => buf.toString("base64url");

type FlowState = { state: string; verifier: string; nonce: string; mobileNumber: string };

/** mobileNumber is empty for login mode (no phone-verified session yet). */
/** Builds the Google consent URL plus a signed cookie value holding the flow secrets. */
export async function startGoogleFlow(origin: string, mobileNumber = "") {
  const flow: FlowState = {
    state: b64url(randomBytes(24)),
    verifier: b64url(randomBytes(32)),
    nonce: b64url(randomBytes(16)),
    mobileNumber,
  };
  const url = new URL(AUTH_URL);
  url.search = new URLSearchParams({
    client_id: env("GOOGLE_CLIENT_ID"),
    redirect_uri: getRedirectUri(origin),
    response_type: "code",
    scope: "openid email",
    state: flow.state,
    nonce: flow.nonce,
    code_challenge: b64url(createHash("sha256").update(flow.verifier).digest()),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();

  const cookie = await new SignJWT({ ...flow })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(`${GOOGLE_STATE_MAX_AGE_SECONDS}s`)
    .sign(secret());
  return { url: url.toString(), cookie };
}

export async function readFlowCookie(value: string | undefined): Promise<FlowState | null> {
  if (!value) return null;
  try {
    const { payload } = await jwtVerify(value, secret(), { algorithms: ["HS256"] });
    const { state, verifier, nonce, mobileNumber } = payload as Record<string, unknown>;
    if ([state, verifier, nonce, mobileNumber].some((v) => typeof v !== "string")) return null;
    return { state, verifier, nonce, mobileNumber } as FlowState;
  } catch {
    return null;
  }
}

/** Exchanges the code and returns the email from a verified ID token. */
export async function exchangeCodeForEmail(
  code: string,
  flow: FlowState,
  origin: string
): Promise<string> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env("GOOGLE_CLIENT_ID"),
      client_secret: env("GOOGLE_CLIENT_SECRET"),
      redirect_uri: getRedirectUri(origin),
      grant_type: "authorization_code",
      code_verifier: flow.verifier,
    }),
  });
  if (!res.ok) throw new Error(`Google token exchange failed (${res.status})`);
  const { id_token } = (await res.json()) as { id_token?: string };
  if (!id_token) throw new Error("Google response had no id_token");

  const { payload } = await jwtVerify(id_token, jwks, {
    issuer: ISSUERS,
    audience: env("GOOGLE_CLIENT_ID"),
  });
  if (payload.nonce !== flow.nonce) throw new Error("Nonce mismatch");
  if (payload.email_verified !== true || typeof payload.email !== "string") {
    throw new Error("Google email is missing or unverified");
  }
  return payload.email.toLowerCase();
}
export async function signPendingEmail(email: string): Promise<string> {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(`${GOOGLE_STATE_MAX_AGE_SECONDS}s`)
    .sign(secret());
}

export async function readPendingEmail(value: string | undefined): Promise<string | null> {
  if (!value) return null;
  try {
    const { payload } = await jwtVerify(value, secret(), { algorithms: ["HS256"] });
    return typeof payload.email === "string" ? payload.email : null;
  } catch {
    return null;
  }
}