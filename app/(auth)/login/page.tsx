"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AuthHeading,
  AuthShell,
  CheckIcon,
  ChevronLeftIcon,
  Field,
  GoogleIcon,
  HOME_PATH,
  PhoneIcon,
  PrimaryButton,
  postJson,
} from "@/components/auth/auth-ui";
import { AuthGate, useAuth } from "@/components/auth/auth-context";
import { useToast } from "@/components/toast";

type Step = "phone" | "otp";

const RESEND_SECONDS = 60;
const OTP_LENGTH = 6;
const MOBILE_LENGTH = 10;
const ONBOARDING_PATH = "/onboarding";

const GOOGLE_ERRORS: Record<string, string> = {
  denied: "Google sign-in was cancelled.",
  invalid_state: "Google sign-in expired. Please try again.",
  unauthenticated: "Your session expired. Please verify your phone number again.",
  email_in_use: "That Google account is already linked to another number.",
  failed: "Google sign-in failed. Please try again.",
};

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();

  const google = params.get("google");
  const [step, setStep] = useState<Step>("phone");
  const [mobileNumber, setMobileNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  // Email from "Continue with Google" still waiting for a phone number.
  // undefined until /api/auth/google/pending answers.
  const [googleEmail, setGoogleEmail] = useState<string | null | undefined>(undefined);
  const toast = useToast();
  const { refresh } = useAuth();

  useEffect(() => {
    let active = true;
    fetch("/api/auth/google/pending", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<{ email: string | null }>) : { email: null }))
      .catch(() => ({ email: null }))
      .then(({ email }) => {
        if (active) setGoogleEmail(email);
      });
    return () => {
      active = false;
    };
  }, [google]);

  // Back from Google we know an email is pending, so don't flash the Google button meanwhile.
  const showGoogle = googleEmail === null || (googleEmail === undefined && google !== "verify_phone");

  async function switchGoogleAccount() {
    try {
      const res = await fetch("/api/auth/google/pending", { method: "DELETE" });
      if (!res.ok) return toast.error("Could not switch account. Please try again.");
      setGoogleEmail(null);
      router.replace("/login");
    } catch {
      toast.error("Network error. Please try again.");
    }
  }

  // Redirect back from /api/auth/google/callback.
  useEffect(() => {
    if (!google) return;
    // Signed in with Google as an onboarded user.
    if (google === "onboarded") router.replace(HOME_PATH);
    // Email linked to a phone-verified session; onboarding answers 409 if the profile exists.
    else if (google === "success") router.replace(ONBOARDING_PATH);
    else if (google === "verify_phone")
      toast.success("Google account verified. Please verify your mobile number to continue.");
    else toast.error(GOOGLE_ERRORS[google] ?? GOOGLE_ERRORS.failed);
  }, [google, router, toast]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setLoading(true);
    try {
      const { ok, data } = await postJson<{ message: string }>("/api/auth/send-otp", { mobileNumber });
      if (!ok) return toast.error(data.error ?? "Could not send OTP.");
      setStep("otp");
      setOtp("");
      setCooldown(RESEND_SECONDS);
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const { ok, data } = await postJson<{ isOnboarded: boolean; attemptsRemaining?: number }>(
        "/api/auth/verify-otp",
        { mobileNumber, otp }
      );
      if (!ok) {
        const left =
          typeof data.attemptsRemaining === "number"
            ? ` ${data.attemptsRemaining} attempt(s) left.`
            : "";
        return toast.error((data.error ?? "Invalid OTP.") + left);
      }
      // The cookie changed without a page load, so update the auth context. From here
      // the login gate treats the user as signed in, and Back won't show this form again.
      await refresh();
      router.replace(data.isOnboarded ? HOME_PATH : ONBOARDING_PATH);
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      {step === "otp" && (
        <button
          type="button"
          onClick={() => setStep("phone")}
          className="mb-5 inline-flex w-fit items-center gap-1.5 text-sm font-medium text-brand/60 transition hover:text-brand"
        >
          <ChevronLeftIcon />
          Change number
        </button>
      )}

      {step === "phone" ? (
        showGoogle ? (
          <AuthHeading lead="Log in to your" accent="Account" sub="Sign in with Google or your mobile number." />
        ) : (
          <AuthHeading stacked lead="Verify your" accent="Mobile Number" sub="One last step: confirm your mobile number to continue." />
        )
      ) : (
        <AuthHeading stacked lead="Verify your" accent="Mobile Number" sub={`Enter the 6-digit code sent to +91 ${mobileNumber}`} />
      )}

      {step === "phone" && (
        <div className="mt-8">
          {googleEmail ? (
            <div className="mb-7">
              <div className="flex h-12 items-center gap-3 rounded-xl border border-brand/10 bg-white px-4 shadow-[0_1px_2px_rgba(30,58,138,0.06)]">
                <GoogleIcon />
                <span className="min-w-0 flex-1 truncate text-[15px] font-medium" title={googleEmail}>
                  {googleEmail}
                </span>
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-terracotta/15 text-terracotta"
                  aria-label="Verified"
                >
                  <CheckIcon />
                </span>
              </div>
              <p className="mt-2 text-xs text-brand/50">
                Not you?{" "}
                <button
                  type="button"
                  onClick={switchGoogleAccount}
                  className="font-semibold text-terracotta underline-offset-4 hover:underline"
                >
                  Use another account
                </button>
              </p>
            </div>
          ) : showGoogle ? (
            <>
              {/* Full-page navigation: the endpoint redirects to Google's consent screen */}
              <a
                href="/api/auth/google?intent=login"
                className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-brand/10 bg-white text-[15px] font-medium shadow-[0_1px_2px_rgba(30,58,138,0.06)] transition hover:-translate-y-px hover:border-brand/20 hover:shadow-md"
              >
                <GoogleIcon />
                Continue with Google
              </a>

              <div className="my-7 flex items-center gap-4 text-xs font-medium uppercase tracking-wider text-brand/40">
                <span className="h-px flex-1 bg-brand/10" />
                or use mobile
                <span className="h-px flex-1 bg-brand/10" />
              </div>
            </>
          ) : null}

          <form onSubmit={sendOtp} className="space-y-5">
            <Field label="Mobile number" htmlFor="mobile">
              <div className="group flex h-12 items-center rounded-xl border border-brand/10 bg-white/70 transition focus-within:border-brand focus-within:bg-white focus-within:ring-4 focus-within:ring-brand/10">
                <span className="flex items-center gap-2 border-r border-brand/10 pl-4 pr-3 text-[15px] font-medium text-brand/70">
                  <PhoneIcon />
                  +91
                </span>
                <input
                  id="mobile"
                  className="h-full w-full bg-transparent px-3 text-[15px] tracking-wide outline-none placeholder:tracking-normal placeholder:text-brand/35"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="9876543210"
                  value={mobileNumber}
                  onChange={(e) =>
                    setMobileNumber(e.target.value.replace(/\D/g, "").slice(0, MOBILE_LENGTH))
                  }
                  onPaste={(e) => {
                    // Accept pasted "+91 98765 43210" or "09876543210" by dropping the prefix.
                    e.preventDefault();
                    let digits = e.clipboardData.getData("text").replace(/\D/g, "");
                    if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
                    else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
                    setMobileNumber(digits.slice(0, MOBILE_LENGTH));
                  }}
                  required
                  autoFocus
                />
              </div>
            </Field>
            <PrimaryButton
              loading={loading}
              loadingText="Sending code"
              disabled={mobileNumber.length !== MOBILE_LENGTH}
            >
              Send OTP
            </PrimaryButton>
          </form>
        </div>
      )}

      {step === "otp" && (
        <form onSubmit={verifyOtp} className="mt-8 space-y-6">
          <OtpInput value={otp} onChange={setOtp} />
          <PrimaryButton loading={loading} loadingText="Verifying" disabled={otp.length !== OTP_LENGTH}>
            Verify & continue
          </PrimaryButton>
          <p className="text-center text-sm text-brand/60">
            Didn&apos;t get the code?{" "}
            {cooldown > 0 ? (
              <span className="font-medium tabular-nums text-brand/40">Resend in {cooldown}s</span>
            ) : (
              <button
                type="button"
                disabled={loading}
                onClick={() => sendOtp()}
                className="font-semibold text-terracotta underline-offset-4 hover:underline disabled:opacity-50"
              >
                Resend OTP
              </button>
            )}
          </p>
        </form>
      )}
    </AuthShell>
  );
}

/** Six boxes that behave like one field: typing advances, backspace goes back, paste fills. */
function OtpInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  // Box to focus once the new value has rendered. Focusing earlier lets the target box's
  // onFocus see the old value and bounce focus back to the box just typed in.
  const pendingFocus = useRef<number | null>(null);
  const focus = (i: number) => refs.current[Math.max(0, Math.min(i, OTP_LENGTH - 1))]?.focus();

  useEffect(() => {
    if (pendingFocus.current === null) return;
    focus(pendingFocus.current);
    pendingFocus.current = null;
  }, [value]);

  function update(next: string, focusIndex: number) {
    // Same value means no re-render, so the effect won't run; focus directly.
    if (next === value) return focus(focusIndex);
    pendingFocus.current = focusIndex;
    onChange(next);
  }

  function fill(start: number, digits: string) {
    const next = (value.slice(0, start) + digits).slice(0, OTP_LENGTH);
    update(next, next.length);
  }

  return (
    <div className="flex justify-between gap-2">
      {Array.from({ length: OTP_LENGTH }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          aria-label={`Digit ${i + 1}`}
          className="h-14 w-full min-w-0 rounded-xl border border-brand/10 bg-white/70 text-center text-xl font-semibold tabular-nums outline-none transition focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10 data-[filled=true]:border-brand/30 data-[filled=true]:bg-white"
          data-filled={Boolean(value[i])}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          autoFocus={i === 0}
          value={value[i] ?? ""}
          onFocus={(e) => {
            // Keep entry contiguous: jump to the first empty box.
            if (i > value.length) focus(value.length);
            else e.target.select();
          }}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "");
            if (!digits) return;
            const at = Math.min(i, value.length);
            // Several digits at once means autofill; otherwise keep the newest keystroke.
            if (digits.length > 2) fill(at, digits);
            else fill(at, digits.slice(-1) + value.slice(at + 1));
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              e.preventDefault();
              const at = value[i] ? i : i - 1;
              if (at < 0) return;
              update(value.slice(0, at) + value.slice(at + 1), at);
            } else if (e.key === "ArrowLeft") focus(i - 1);
            else if (e.key === "ArrowRight") focus(i + 1);
          }}
          onPaste={(e) => {
            e.preventDefault();
            const digits = e.clipboardData.getData("text").replace(/\D/g, "");
            if (digits) fill(0, digits);
          }}
        />
      ))}
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthGate allow="unauthenticated">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthGate>
  );
}
