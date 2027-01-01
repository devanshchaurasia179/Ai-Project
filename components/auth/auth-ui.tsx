import Image from "next/image";
import { assets } from "@/lib/assets";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { ToastViewport } from "@/components/toast";

/* Shared look for the /login and /onboarding screens. */

/** Where signed-in, onboarded users go. */
export const HOME_PATH = AUTH_ROUTES.authenticated;

export async function postJson<T>(
  url: string,
  body: unknown,
  method: "POST" | "PATCH" = "POST"
): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: "Unexpected server response." }));
  return { ok: res.ok, status: res.status, data };
}

/** Frosted card that sits on the artwork (the quote, the onboarding profile preview). */
export const glassCardClass =
  "rounded-2xl border border-white/25 bg-white/10 p-5 shadow-2xl backdrop-blur-md";

/** Background artwork, the form card, and the glass cards on the right. */
export function AuthShell({
  children,
  aside,
}: {
  children: React.ReactNode;
  /** Glass card at the bottom of the artwork (large screens). Defaults to the quote. */
  aside?: React.ReactNode;
}) {
  return (
    <main className="relative flex h-dvh overflow-hidden bg-cream p-3 text-brand sm:p-4">
      {/* Artwork fills the frame; its cream left edge sits behind the card */}
      <div className="absolute inset-3 overflow-hidden rounded-[28px] sm:inset-4">
        <Image
          src={assets.loginBg}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[65%_center] lg:object-center"
        />
      </div>

      {/* Form card: full-bleed on phones, floating over the artwork on tablets, docked left on
          desktop. Below lg it sits on the navy part of the artwork, so it stays opaque there;
          a translucent card would blur the navy into grey. */}
      <section className="relative z-10 flex min-h-0 w-full flex-col overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-[24px] border border-white/70 bg-cream px-6 py-8 shadow-[0_24px_60px_-20px_rgba(30,58,138,0.35)] sm:m-auto sm:max-h-full sm:max-w-[520px] sm:px-12 lg:m-3 lg:bg-cream/90 lg:backdrop-blur-xl">
        <ToastViewport />
        <Logo />
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10">
          {children}
        </div>
        <p className="flex items-center justify-center gap-1.5 text-xs text-brand/45">
          <LockIcon />
          Encrypted sign-in · Your data stays yours
        </p>
      </section>

      {/* Copy over the artwork, large screens only */}
      <div className="pointer-events-none relative z-10 hidden flex-1 flex-col justify-between p-10 pl-5 text-white lg:flex">
        <div className="flex items-center gap-3 self-end rounded-2xl border border-white/25 bg-white/10 px-4 py-3 shadow-lg backdrop-blur-md">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30">
            <UsersIcon />
          </span>
          <p className="font-subheading text-sm">
            <span className="font-heading text-lg font-semibold tracking-wide">1k+</span> users trust us
          </p>
        </div>

        {aside ?? <QuoteCard />}
      </div>
    </main>
  );
}

function QuoteCard() {
  return (
    <figure className={`${glassCardClass} max-w-sm self-start`}>
      <QuoteIcon />
      <blockquote className="mt-3 font-subheading text-base font-medium leading-snug">
        The noblest pleasure is the joy of{" "}
        <span className="font-script text-[1.15em] font-semibold text-[#e07a5f]">understanding.</span>
      </blockquote>
      <figcaption className="mt-3 flex items-center gap-3 font-body text-xs text-white/80">
        <span className="h-px w-5 bg-white/50" />
        Leonardo da Vinci
      </figcaption>
    </figure>
  );
}

export function AuthHeading({
  lead,
  accent,
  sub,
  stacked = false,
}: {
  lead: string;
  accent: string;
  sub: React.ReactNode;
  /** Put the accent word on its own line. */
  stacked?: boolean;
}) {
  return (
    <>
      <h1 className="font-heading text-[38px] font-semibold uppercase leading-[1.1] tracking-[0.01em] sm:text-[44px]">
        {lead}{" "}
        <span
          className={`${stacked ? "block " : ""}font-script text-[1.1em] font-semibold normal-case tracking-normal text-terracotta`}
        >
          {accent}
        </span>
      </h1>
      <p className="mt-3 font-subheading text-[15px] leading-relaxed text-brand/60">{sub}</p>
    </>
  );
}

export const inputClass =
  "h-full w-full bg-transparent pr-4 text-[15px] outline-none placeholder:text-brand/35";

export function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-sm font-medium text-brand/80">
        {label}
      </label>
      {children}
    </div>
  );
}

export function IconInput({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex h-12 items-center gap-3 rounded-xl border border-brand/10 bg-white/70 pl-4 text-brand/50 transition focus-within:border-brand focus-within:bg-white focus-within:text-brand focus-within:ring-4 focus-within:ring-brand/10">
      {icon}
      <div className="h-full flex-1 text-brand">{children}</div>
    </div>
  );
}

export function PrimaryButton({
  loading,
  loadingText,
  disabled,
  children,
}: {
  loading: boolean;
  loadingText: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand to-[#2d4fb3] text-[15px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(30,58,138,0.7)] transition hover:-translate-y-px hover:shadow-[0_14px_28px_-10px_rgba(30,58,138,0.8)] active:translate-y-0 disabled:pointer-events-none disabled:opacity-60 disabled:shadow-none"
    >
      {loading ? (
        <>
          <SpinnerIcon />
          {loadingText}
        </>
      ) : (
        <>
          {children}
          <ArrowRightIcon />
        </>
      )}
    </button>
  );
}

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-[0_6px_14px_-6px_rgba(30,58,138,0.8)]">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
          {/* "K" with a terracotta spark */}
          <path d="M7 4v16M17 4l-8 8 8 8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="19.5" cy="12" r="2" fill="#c4553a" />
        </svg>
      </span>
      <span className="font-heading text-xl font-semibold tracking-[0.04em]">
        Krit<span className="text-terracotta">Ai</span>
      </span>
    </div>
  );
}

/* ---------- Icons ---------- */

const iconProps = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

function ArrowRightIcon() {
  return (
    <svg {...iconProps} className="transition-transform group-hover:translate-x-0.5">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function ChevronLeftIcon() {
  return (
    <svg {...iconProps} width={16} height={16}>
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

export function PhoneIcon() {
  return (
    <svg {...iconProps} width={16} height={16}>
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
      <path d="M11 18h2" />
    </svg>
  );
}

export function UserIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0116 0" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0113 0" />
      <path d="M16 4.6a3.5 3.5 0 010 6.8M18 14.2a6.5 6.5 0 013.5 5.8" />
    </svg>
  );
}

export function CalendarIcon() {
  return (
    <svg {...iconProps}>
      <rect x="3" y="5" width="18" height="16" rx="2.5" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg {...iconProps} width={14} height={14}>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 018 0v4" />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg {...iconProps} width={12} height={12} strokeWidth={2.6}>
      <path d="M6 12.5l4 4 8-9" />
    </svg>
  );
}

export function AlertIcon() {
  return (
    <svg {...iconProps} width={12} height={12} strokeWidth={2.6}>
      <path d="M12 7v6M12 17h.01" />
    </svg>
  );
}

function QuoteIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="#e07a5f" aria-hidden>
      <path d="M9.5 6C6.5 6.8 4 9.6 4 13.2V18h6v-6H7.1c.3-1.9 1.5-3.2 3.2-3.8L9.5 6zm10 0c-3 .8-5.5 3.6-5.5 7.2V18h6v-6h-2.9c.3-1.9 1.5-3.2 3.2-3.8L19.5 6z" />
    </svg>
  );
}

function SpinnerIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" className="animate-spin" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" fill="none" />
      <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
      <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
    </svg>
  );
}
