// Global auth state for Client Components: who is signed in, and the user's data if so.
// The auth_token cookie is httpOnly, so the session is read from GET /api/auth/session.
"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AUTH_ROUTES, type SessionStatus } from "@/lib/auth-routes";
import type { Session, SessionUser } from "@/lib/session";

const UNAUTHENTICATED: Session = { status: "unauthenticated" };

type AuthContextType = {
  /** null until the first session request has answered. */
  session: Session | null;
  /** "loading" until the session is known. */
  status: SessionStatus | "loading";
  /** The onboarded user, or null. */
  user: SessionUser | null;
  /** True until the first session request has finished. */
  loading: boolean;
  /**
   * Re-reads the session. Call it after anything that changes the cookie without
   * a page load (verify-otp, onboarding). Resolves to null if the request failed,
   * leaving the previous session in place.
   */
  refresh: () => Promise<Session | null>;
  /** Clears the auth cookies, then goes to /login. Throws if the request fails. */
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

async function fetchSession(): Promise<Session> {
  const res = await fetch("/api/auth/session", { cache: "no-store" });
  if (!res.ok) throw new Error(`Session request failed (${res.status})`);
  return (await res.json()) as Session;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  // Callers that refresh at the same moment (provider + gate on first load) share one request.
  const inflight = useRef<Promise<Session | null> | null>(null);

  const refresh = useCallback(() => {
    inflight.current ??= fetchSession()
      .then((next) => {
        setSession(next);
        return next;
      })
      .catch((error) => {
        console.error("[auth] Could not load session:", error);
        return null;
      })
      .finally(() => {
        inflight.current = null;
        setLoading(false);
      });
    return inflight.current;
  }, []);

  const logout = useCallback(async () => {
    const res = await fetch("/api/auth/logout", { method: "POST" });
    if (!res.ok) throw new Error(`Logout failed (${res.status})`);
    setSession(UNAUTHENTICATED);
    router.replace(AUTH_ROUTES.unauthenticated);
    // Drop Server Component output rendered for the signed-in user.
    router.refresh();
  }, [router]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<AuthContextType>(
    () => ({
      session,
      status: session?.status ?? "loading",
      user: session?.status === "authenticated" ? session.user : null,
      loading,
      refresh,
      logout,
    }),
    [session, loading, refresh, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>.");
  return ctx;
}

/**
 * Renders its children only for the given session state and sends everyone else to
 * the page for their state (see AUTH_ROUTES). proxy.ts covers requests that reach the
 * server; this covers pages the router shows from its cache, like pressing Back to
 * /login after verifying the OTP.
 */
export function AuthGate({ allow, children }: { allow: SessionStatus; children: React.ReactNode }) {
  const router = useRouter();
  const { session, refresh } = useAuth();

  // Check against the cookie on every show (mount, or returning to a page the router
  // kept hidden) rather than trusting the stored session, which may be out of date.
  // Redirecting on a stale value could bounce between this gate and proxy.ts.
  useEffect(() => {
    let active = true;
    const check = () =>
      refresh().then((fresh) => {
        if (active && fresh && fresh.status !== allow) router.replace(AUTH_ROUTES[fresh.status]);
      });
    // Restored from the browser's back-forward cache: effects don't re-run on their own.
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) void check();
    };

    void check();
    window.addEventListener("pageshow", onPageShow);
    return () => {
      active = false;
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [allow, refresh, router]);

  // Hide the page as soon as the session is known not to belong here, so a signed-in
  // user never sees the login form while the redirect happens.
  if (session && session.status !== allow) return null;
  return children;
}
