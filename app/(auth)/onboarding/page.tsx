"use client";

import { Fragment, startTransition, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertIcon, CheckIcon, ChevronLeftIcon, HOME_PATH, postJson } from "@/components/auth/auth-ui";
import { AuthGate, useAuth } from "@/components/auth/auth-context";
import { ToastViewport, useToast } from "@/components/toast";

const LOGIN_PATH = "/login";
// Same limits as /api/auth/onboarding.
const NAME_MIN = 2;
const NAME_MAX = 50;
const MIN_YEAR = 1900;

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** Keys that jump to the next date box, so "15/08/1998" can be typed as written. */
const SEPARATORS = ["/", "-", ".", " "];

type Step = "name" | "dob";
type DobParts = { day: string; month: string; year: string };
type Part = keyof DobParts;
type Dob =
  | { kind: "incomplete" }
  | { kind: "invalid"; part: Part | "all"; message: string }
  | { kind: "valid"; iso: string; day: number; month: number; year: number };
type ValidDob = Extract<Dob, { kind: "valid" }>;

const EMPTY_DOB: DobParts = { day: "", month: "", year: "" };

// padAbove: a first digit above it can't start a two-digit value, so typing "5" means "05".
const PARTS: { key: Part; label: string; placeholder: string; max: number; padAbove?: number }[] = [
  { key: "day", label: "Day", placeholder: "DD", max: 2, padAbove: 3 },
  { key: "month", label: "Month", placeholder: "MM", max: 2, padAbove: 1 },
  { key: "year", label: "Year", placeholder: "YYYY", max: 4 },
];

const pad2 = (n: number) => String(n).padStart(2, "0");
const isLeapYear = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const daysInMonth = (y: number, m: number) =>
  [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
const invalid = (part: Part | "all", message: string): Dob => ({ kind: "invalid", part, message });

/**
 * Same rules as the API: a real date from 1900 up to today. Each box is checked as soon as
 * it's full, so a slip shows before the whole date is typed. `today` is "YYYY-MM-DD"
 * (UTC, like the server), or undefined until mounted.
 */
function checkDob({ day, month, year }: DobParts, today?: string): Dob {
  const d = Number(day);
  const m = Number(month);
  const y = Number(year);
  const complete = day !== "" && month !== "" && year.length === 4;

  if ((day.length === 2 || complete) && (d < 1 || d > 31))
    return invalid("day", "Day should be between 01 and 31.");
  if ((month.length === 2 || complete) && (m < 1 || m > 12))
    return invalid("month", "Month should be between 01 and 12.");
  if (year.length === 4 && y < MIN_YEAR) return invalid("year", `Enter a year from ${MIN_YEAR} onwards.`);
  if (year.length === 4 && today && y > Number(today.slice(0, 4)))
    return invalid("year", "That year is in the future.");
  if (!complete) return { kind: "incomplete" };

  const last = daysInMonth(y, m);
  if (d > last)
    return invalid("day", m === 2 ? `February ${y} only has ${last} days.` : `${MONTHS[m - 1]} only has ${last} days.`);
  const iso = `${year}-${pad2(m)}-${pad2(d)}`;
  if (today && iso > today) return invalid("all", "That date is in the future.");
  return { kind: "valid", iso, day: d, month: m, year: y };
}

/** "Saturday, 15 August 1998". Builds the date from its parts, so no clock is read. */
function longDate({ day, month, year }: ValidDob) {
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${weekday}, ${day} ${MONTHS[month - 1]} ${year}`;
}

/** Reads a whole pasted date: "15/08/1998", "15-8-1998", "1998-08-15" or "15081998". */
function parseDate(text: string): DobParts | null {
  const parts = text.split(/\D+/).filter(Boolean);
  let day: string;
  let month: string;
  let year: string;
  if (parts.length === 3) [day, month, year] = parts[0].length === 4 ? [parts[2], parts[1], parts[0]] : parts;
  else if (parts.length === 1 && parts[0].length === 8)
    [day, month, year] = [parts[0].slice(0, 2), parts[0].slice(2, 4), parts[0].slice(4)];
  else return null;
  if (day.length > 2 || month.length > 2 || year.length !== 4) return null;
  return { day: day.padStart(2, "0"), month: month.padStart(2, "0"), year };
}

export default function OnboardingPage() {
  return (
    <AuthGate allow="onboarding">
      <OnboardingForm />
    </AuthGate>
  );
}

function OnboardingForm() {
  const router = useRouter();
  const toast = useToast();
  const { session, refresh, logout } = useAuth();
  const [step, setStep] = useState<Step>("name");
  // null until the user types: shows the name an unfinished onboarding already saved.
  const [typedName, setName] = useState<string | null>(null);
  const savedName = session?.status === "onboarding" ? session.name : null;
  const name = typedName ?? savedName ?? "";
  const [dobParts, setDobParts] = useState<DobParts>(EMPTY_DOB);
  const [saving, setSaving] = useState(false);
  // Set after mount: reading the current time during render breaks prerendering.
  const [today, setToday] = useState<string | undefined>(undefined);
  const headingId = useId();

  useEffect(() => {
    startTransition(() => setToday(new Date().toISOString().slice(0, 10)));
  }, []);

  // Pages stay mounted (hidden) after navigating away; don't come back to a spinning button.
  useLayoutEffect(() => () => setSaving(false), []);

  const cleanName = name.trim().replace(/\s+/g, " ");
  const nameValid = cleanName.length >= NAME_MIN;
  const firstName = nameValid ? cleanName.split(" ")[0] : "";
  const dob = checkDob(dobParts, today);

  /**
   * Handles a failed save. 409 = already onboarded, so the session is valid; just continue.
   * 401 = no phone-verified session (opened directly or expired): start over.
   * Returns true when it navigated away (keep the button spinning until the next page shows).
   */
  async function leaveOnSaveError(status: number, error?: string) {
    if (status === 409) {
      await refresh();
      router.replace(HOME_PATH);
      return true;
    }
    if (status === 401) {
      toast.error("Your session expired. Please log in again.");
      router.replace(LOGIN_PATH);
      return true;
    }
    toast.error(error ?? "Could not save your details. Please try again.");
    return false;
  }

  // Step 1: the name is saved as soon as the user continues.
  async function goToDob(e: React.FormEvent) {
    e.preventDefault();
    if (!nameValid || saving) return;
    if (cleanName === savedName) return setStep("dob");
    setSaving(true);
    try {
      const { ok, status, data } = await postJson<{ message: string }>(
        "/api/auth/onboarding",
        { name: cleanName },
        "PATCH"
      );
      if (ok) {
        setSaving(false);
        return setStep("dob");
      }
      if (await leaveOnSaveError(status, data.error)) return;
    } catch {
      toast.error("Network error. Please try again.");
    }
    setSaving(false);
  }

  // Last step: saves the date of birth (and the name again) and completes onboarding.
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!nameValid || dob.kind !== "valid" || saving) return;
    setSaving(true);
    try {
      const { ok, status, data } = await postJson<{ message: string }>("/api/auth/onboarding", {
        name: cleanName,
        dateOfBirth: dob.iso,
      });
      // The button keeps spinning until the next page takes over.
      if (ok) {
        // New token cookie, no page load: update the auth context.
        await refresh();
        return router.replace(HOME_PATH);
      }
      if (await leaveOnSaveError(status, data.error)) return;
    } catch {
      toast.error("Network error. Please try again.");
    }
    setSaving(false);
  }


  return (
    <main className="relative flex min-h-dvh flex-col bg-beige px-6 text-brand selection:bg-terracotta/20">
      <ToastViewport />

      <div className="flex flex-1 flex-col items-center justify-center py-16">
        {step === "name" ? (
          <form
            key="name"
            onSubmit={goToDob}
            className="flex w-full max-w-3xl animate-step-in flex-col items-center text-center motion-reduce:animate-none"
          >
            <Heading id={headingId} lead="What can we" accent="call you?" />

            <input
              aria-labelledby={headingId}
              className="mt-12 w-full max-w-md border-b border-brand/15 bg-transparent pb-3 text-center font-display text-4xl text-brand caret-terracotta outline-none transition-colors placeholder:text-brand/25 focus:border-brand/50 sm:text-5xl"
              type="text"
              autoComplete="name"
              autoCapitalize="words"
              spellCheck={false}
              enterKeyHint="next"
              placeholder="Your name"
              minLength={NAME_MIN}
              maxLength={NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />

            <div className="mt-10">
              <TextButton show={nameValid} loading={saving}>
                Continue
              </TextButton>
            </div>
          </form>
        ) : (
          <form
            key="dob"
            onSubmit={submit}
            className="flex w-full max-w-3xl animate-step-in flex-col items-center text-center motion-reduce:animate-none"
          >
            <p className="mb-6 font-body text-xs uppercase tracking-[0.3em] text-brand/45 [overflow-wrap:anywhere]">
              Lovely to meet you, {firstName}
            </p>
            <Heading id={headingId} lead="When's your" accent="birthday?" />

            <div className="mt-12 w-full max-w-sm">
              <DobField value={dobParts} onChange={setDobParts} dob={dob} />
            </div>

            <div className="mt-8 flex items-center gap-8">
              <button
                type="button"
                onClick={() => setStep("name")}
                disabled={saving}
                className="inline-flex items-center gap-1.5 font-body text-xs uppercase tracking-[0.3em] text-brand/45 transition hover:text-brand disabled:pointer-events-none disabled:opacity-40"
              >
                <ChevronLeftIcon />
                Back
              </button>
              <TextButton show={dob.kind === "valid"} loading={saving}>
                Finish
              </TextButton>
            </div>
          </form>
        )}
      </div>

      {/* /login is closed to phone-verified sessions, so this is the way back to it. */}
      <p className="pb-8 text-center font-body text-xs tracking-wide text-brand/40">
        Wrong number?{" "}
        <button
          type="button"
          disabled={saving}
          onClick={() => logout().catch(() => toast.error("Network error. Please try again."))}
          className="text-brand/70 underline decoration-brand/20 underline-offset-4 transition hover:text-terracotta hover:decoration-terracotta disabled:opacity-50"
        >
          Use a different one
        </button>
      </p>
    </main>
  );
}

/** Big serif question with the last words in italic terracotta. */
function Heading({ id, lead, accent }: { id: string; lead: string; accent: string }) {
  return (
    <h1
      id={id}
      className="font-display text-[clamp(3rem,9vw,6.5rem)] leading-[0.95] tracking-[-0.02em] text-brand [overflow-wrap:anywhere]"
    >
      {lead} <em className="italic text-terracotta">{accent}</em>
    </h1>
  );
}

/** Quiet submit link that fades in once the answer is valid. */
function TextButton({ show, loading, children }: { show: boolean; loading: boolean; children: React.ReactNode }) {
  const visible = show || loading;
  return (
    <button
      type="submit"
      disabled={!show || loading}
      aria-hidden={!visible}
      tabIndex={visible ? undefined : -1}
      className={`group inline-flex items-center gap-3 font-body text-xs uppercase tracking-[0.3em] text-brand transition duration-500 motion-reduce:transition-none ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
      }`}
    >
      {loading ? "Saving…" : children}
      <span
        aria-hidden
        className="font-display text-2xl normal-case tracking-normal text-terracotta transition-transform group-hover:translate-x-1"
      >
        →
      </span>
    </button>
  );
}


const partBase =
  "w-full min-w-0 border-b bg-transparent pb-2 text-center font-display text-4xl tabular-nums text-brand caret-terracotta outline-none transition-colors placeholder:text-brand/25";
const partOk = "border-brand/15 focus:border-brand/50 data-[filled=true]:border-brand/30";
const partError = "border-red-400 text-red-700 focus:border-red-500";

/**
 * DD / MM / YYYY boxes that behave like one field: typing moves on when a box is full
 * ("5" in the day box is "05"), "/" or "-" jumps ahead, backspace in an empty box goes back,
 * and pasting a whole date fills all three.
 */
function DobField({
  value,
  onChange,
  dob,
}: {
  value: DobParts;
  onChange: React.Dispatch<React.SetStateAction<DobParts>>;
  dob: Dob;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const statusId = useId();
  const focusPart = (i: number) => refs.current[i]?.focus();

  const setPart = (key: Part, v: string) => onChange((prev) => ({ ...prev, [key]: v }));
  // "5" becomes "05" once the box is left. Reads the latest state rather than the DOM, so it
  // can't undo a paste that filled every box in the same tick.
  const padPart = (key: Part) =>
    onChange((prev) => (prev[key].length === 1 && prev[key] !== "0" ? { ...prev, [key]: `0${prev[key]}` } : prev));
  const isInvalid = (key: Part) => dob.kind === "invalid" && (dob.part === key || dob.part === "all");

  return (
    <fieldset className="w-full min-w-0">
      <legend className="sr-only">Date of birth</legend>

      <div className="flex items-end gap-3">
        {PARTS.map((part, i) => (
          <Fragment key={part.key}>
            {i > 0 && (
              <span aria-hidden className="pb-2 font-display text-3xl text-brand/20">
                /
              </span>
            )}
            <input
              ref={(el) => {
                refs.current[i] = el;
              }}
              aria-label={part.label}
              aria-invalid={isInvalid(part.key)}
              aria-describedby={statusId}
              className={`${partBase} ${isInvalid(part.key) ? partError : partOk} ${
                part.key === "year" ? "flex-[1.5]" : "flex-1"
              }`}
              data-filled={value[part.key] !== ""}
              type="text"
              inputMode="numeric"
              autoComplete={`bday-${part.key}`}
              enterKeyHint={i < PARTS.length - 1 ? "next" : "done"}
              placeholder={part.placeholder}
              value={value[part.key]}
              autoFocus={i === 0}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => {
                const native = e.nativeEvent as InputEvent;
                const inserting = !native.inputType || native.inputType.startsWith("insert");
                let v = e.currentTarget.value.replace(/\D/g, "");
                if (v.length > part.max) {
                  // A keystroke in a full box starts it over; anything longer (autofill) is trimmed.
                  const typed = (native.data ?? "").replace(/\D/g, "");
                  v = typed.length === 1 ? typed : v.slice(0, part.max);
                }
                if (inserting && part.padAbove !== undefined && v.length === 1 && Number(v) > part.padAbove) {
                  v = `0${v}`;
                }
                setPart(part.key, v);
                if (inserting && v.length === part.max && i < PARTS.length - 1) focusPart(i + 1);
              }}
              onKeyDown={(e) => {
                const el = e.currentTarget;
                if (e.key === "Backspace" && el.value === "" && i > 0) {
                  e.preventDefault();
                  focusPart(i - 1);
                } else if (e.key === "ArrowLeft" && el.selectionStart === 0 && i > 0) {
                  e.preventDefault();
                  focusPart(i - 1);
                } else if (e.key === "ArrowRight" && el.selectionEnd === el.value.length && i < PARTS.length - 1) {
                  e.preventDefault();
                  focusPart(i + 1);
                } else if (SEPARATORS.includes(e.key)) {
                  e.preventDefault();
                  if (el.value !== "" && i < PARTS.length - 1) {
                    if (part.padAbove !== undefined) padPart(part.key);
                    focusPart(i + 1);
                  }
                }
              }}
              onBlur={part.padAbove !== undefined ? () => padPart(part.key) : undefined}
              onPaste={(e) => {
                const parsed = parseDate(e.clipboardData.getData("text"));
                if (!parsed) return; // part of a date: paste into this box as usual
                e.preventDefault();
                onChange(parsed);
                focusPart(PARTS.length - 1);
              }}
            />
          </Fragment>
        ))}
      </div>

      <p id={statusId} aria-live="polite" className="mt-5 min-h-5 font-body text-sm">
        {dob.kind === "invalid" && (
          <span key={dob.message} className="flex animate-fade-in items-center justify-center gap-2 text-red-600">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-100">
              <AlertIcon />
            </span>
            {dob.message}
          </span>
        )}
        {dob.kind === "valid" && (
          <span key={dob.iso} className="flex animate-fade-in items-center justify-center gap-2 text-brand/60">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-terracotta/15 text-terracotta">
              <CheckIcon />
            </span>
            {longDate(dob)}
          </span>
        )}
      </p>
    </fieldset>
  );
}
