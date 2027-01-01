"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

type ToastType = "error" | "success";
type Toast = { id: number; type: ToastType; message: string };
type ToastApi = { error: (message: string) => void; success: (message: string) => void };

const DURATION_MS = 4500;
const MAX_TOASTS = 3;

const ToastContext = createContext<ToastApi | null>(null);
// Separate so components that only call toast.error() don't re-render on every toast.
const ToastListContext = createContext<{ toasts: Toast[]; dismiss: (id: number) => void } | null>(null);

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>.");
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (type: ToastType, message: string) => {
      const id = ++nextId.current;
      setToasts((list) => {
        // Skip a repeat of a message that's still on screen (double clicks, dev double effects).
        if (list.some((t) => t.message === message && t.type === type)) return list;
        return [...list, { id, type, message }].slice(-MAX_TOASTS);
      });
      setTimeout(() => dismiss(id), DURATION_MS);
    },
    [dismiss]
  );

  const api = useMemo<ToastApi>(
    () => ({ error: (m) => show("error", m), success: (m) => show("success", m) }),
    [show]
  );

  const list = useMemo(() => ({ toasts, dismiss }), [toasts, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      <ToastListContext.Provider value={list}>{children}</ToastListContext.Provider>
    </ToastContext.Provider>
  );
}

/**
 * Where toasts render. Place it inside a positioned element (the login card);
 * it pins to that element's top-right corner.
 */
export function ToastViewport() {
  const ctx = useContext(ToastListContext);
  if (!ctx) return null;
  const { toasts, dismiss } = ctx;

  return (
    <div className="pointer-events-none absolute right-4 top-4 z-50 flex max-w-[calc(100%-2rem)] flex-col items-end gap-2 sm:right-6 sm:top-6 sm:max-w-sm">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.type === "error" ? "alert" : "status"}
          className="pointer-events-auto flex w-fit animate-toast-in items-start gap-3 rounded-2xl border border-brand/10 bg-white/95 py-3 pl-4 pr-3 font-body text-sm text-brand shadow-[0_18px_40px_-16px_rgba(30,58,138,0.45)] backdrop-blur-xl"
        >
          <span
            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
              t.type === "error" ? "bg-red-100 text-red-600" : "bg-terracotta/15 text-terracotta"
            }`}
          >
            {t.type === "error" ? <AlertIcon /> : <CheckIcon />}
          </span>
          <p className="flex-1 pt-0.5 leading-snug">{t.message}</p>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label="Dismiss"
            className="rounded-lg p-1 text-brand/40 transition hover:bg-brand/5 hover:text-brand"
          >
            <CloseIcon />
          </button>
        </div>
      ))}
    </div>
  );
}

const iconProps = {
  width: 14,
  height: 14,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.4,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

function AlertIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 7v6M12 17h.01" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg {...iconProps}>
      <path d="M6 12.5l4 4 8-9" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg {...iconProps} width={16} height={16} strokeWidth={2}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}
