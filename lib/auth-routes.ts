/**
 * Where each session state belongs. Shared by proxy.ts (server), requireUser()
 * and <AuthGate> (client), so all three redirect the same way.
 */
export const AUTH_ROUTES = {
  unauthenticated: "/login",
  onboarding: "/onboarding",
  authenticated: "/dashboard",
} as const;

export type SessionStatus = keyof typeof AUTH_ROUTES;
