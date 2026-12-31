"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

type Step = "phone" | "otp" | "onboarding";

const RESEND_SECONDS = 60;
const HOME_PATH = "/";

const GOOGLE_ERRORS: Record<string, string> = {
  denied: "Google sign-in was cancelled.",
  invalid_state: "Google sign-in expired. Please try again.",
  unauthenticated: "Your session expired. Please verify your phone number again.",
  email_in_use: "That Google account is already linked to another number.",
  failed: "Google sign-in failed. Please try again.",
};

async function post<T>(url: string, body: unknown): Promise<{ ok: boolean; data: T & { error?: string } }> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: "Unexpected server response." }));
  return { ok: res.ok, data };
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();

  const google = params.get("google");
  // "success" = email linked to a phone-verified session. We cannot tell if the profile
  // exists, so show onboarding; the API answers 409 if it does and we continue home.
  const [step, setStep] = useState<Step>(google === "success" ? "onboarding" : "phone");
  const [mobileNumber, setMobileNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(
    google && !["onboarded", "verify_phone", "success"].includes(google)
      ? (GOOGLE_ERRORS[google] ?? GOOGLE_ERRORS.failed)
      : ""
  );
  const [info, setInfo] = useState(
    google === "verify_phone"
      ? "Google account verified. Please verify your mobile number to continue."
      : google === "success"
        ? "Google account linked. Just a few more details."
        : ""
  );

  // Redirect back from /api/auth/google/callback: a signed-in Google user goes home.
  useEffect(() => {
    if (google === "onboarded") router.replace(HOME_PATH);
  }, [google, router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const { ok, data } = await post<{ message: string }>("/api/auth/send-otp", { mobileNumber });
      if (!ok) return setError(data.error ?? "Could not send OTP.");
      setStep("otp");
      setOtp("");
      setCooldown(RESEND_SECONDS);
      setInfo(`OTP sent to ${mobileNumber}.`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const { ok, data } = await post<{ isOnboarded: boolean; attemptsRemaining?: number }>(
        "/api/auth/verify-otp",
        { mobileNumber, otp }
      );
      if (!ok) {
        const left =
          typeof data.attemptsRemaining === "number"
            ? ` ${data.attemptsRemaining} attempt(s) left.`
            : "";
        return setError((data.error ?? "Invalid OTP.") + left);
      }
      if (data.isOnboarded) router.replace(HOME_PATH);
      else setStep("onboarding");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function submitOnboarding(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const { ok, data } = await post<{ message: string }>("/api/auth/onboarding", { name, dateOfBirth });
      if (ok) return router.replace(HOME_PATH);
      // Already onboarded means the session is valid; just continue.
      if (!ok && data.error === "You are already onboarded.") return router.replace(HOME_PATH);
      setError(data.error ?? "Could not complete onboarding.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const today = new Date().toISOString().slice(0, 10);

  const input =
    "w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2.5 text-base outline-none focus:border-zinc-900 dark:border-zinc-700 dark:focus:border-zinc-300";
  const primaryBtn =
    "w-full rounded-lg bg-foreground px-4 py-2.5 font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50";

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 p-6 shadow-sm dark:border-zinc-800">
        <h1 className="text-2xl font-semibold tracking-tight">
          {step === "onboarding" ? "Complete your profile" : "Log in"}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          {step === "phone" && "Enter your mobile number to get a one-time password."}
          {step === "otp" && "Enter the 6-digit code we sent you."}
          {step === "onboarding" && "Tell us a bit about yourself to finish signing up."}
        </p>

        <div aria-live="polite" className="mt-4 space-y-2">
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
              {error}
            </p>
          )}
          {info && !error && (
            <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700 dark:bg-green-950 dark:text-green-300">
              {info}
            </p>
          )}
        </div>

        {step === "phone" && (
          <form onSubmit={sendOtp} className="mt-4 space-y-4">
            <label className="block text-sm font-medium">
              Mobile number
              <div className="mt-1 flex items-center gap-2">
                <span className="text-zinc-500">+91</span>
                <input
                  className={input}
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="9876543210"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  required
                  autoFocus
                />
              </div>
            </label>
            <button className={primaryBtn} disabled={loading || !mobileNumber.trim()}>
              {loading ? "Sending..." : "Send OTP"}
            </button>
            <div className="flex items-center gap-3 text-xs text-zinc-500">
              <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
              or
              <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
            </div>
            {/* Full-page navigation: the endpoint redirects to Google's consent screen */}
            <a
              href="/api/auth/google?intent=login"
              className="block w-full rounded-lg border border-zinc-300 px-4 py-2.5 text-center font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
            >
              Continue with Google
            </a>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={verifyOtp} className="mt-4 space-y-4">
            <label className="block text-sm font-medium">
              One-time password
              <input
                className={`${input} mt-1 text-center font-mono tracking-[0.5em]`}
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="------"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                required
                autoFocus
              />
            </label>
            <button className={primaryBtn} disabled={loading || otp.length !== 6}>
              {loading ? "Verifying..." : "Verify & continue"}
            </button>
            <div className="flex justify-between text-sm">
              <button
                type="button"
                className="text-zinc-600 underline dark:text-zinc-400"
                onClick={() => {
                  setStep("phone");
                  setError("");
                  setInfo("");
                }}
              >
                Change number
              </button>
              <button
                type="button"
                className="underline disabled:no-underline disabled:opacity-50"
                disabled={cooldown > 0 || loading}
                onClick={() => sendOtp()}
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
              </button>
            </div>
          </form>
        )}

        {step === "onboarding" && (
          <form onSubmit={submitOnboarding} className="mt-4 space-y-4">
            {(
              <label className="block text-sm font-medium">
                Full name
                <input
                  className={`${input} mt-1`}
                  type="text"
                  autoComplete="name"
                  minLength={2}
                  maxLength={50}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoFocus
                />
              </label>
            )}
            {(
              <label className="block text-sm font-medium">
                Date of birth
                <input
                  className={`${input} mt-1`}
                  type="date"
                  autoComplete="bday"
                  min="1900-01-01"
                  max={today}
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  required
                />
              </label>
            )}
            <button className={primaryBtn} disabled={loading}>
              {loading ? "Saving..." : "Finish"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
