// Session helper.
//
// Production safety gate (Pilot Hardening 1):
//   - In production, this module refuses to return the hardcoded demo user
//     under any condition. There is no env flag, no override path, no
//     "but only for this one route" exception. The thrown error is loud and
//     names the missing configuration so the failure is obvious in logs.
//   - In development and test, the hardcoded demo user is returned by default
//     so the existing pipeline tests and a local demo workflow keep working.
//   - DEMO_AUTH_ENABLED is an optional explicit toggle:
//       unset / "true" in dev or test → demo user is returned (default).
//       "false" in dev or test       → null (use to exercise logged-out flows).
//       "true" in production         → refused at env load (see lib/env.ts).
//
// This module does NOT implement real auth. Real auth replaces getCurrentUser
// in a later step. Until then, production deploys cannot serve a session.

export type UserRole = "ADMIN" | "REVIEWER" | "CONTRIBUTOR" | "VIEWER";

export interface SessionUser {
  id: string;
  email: string;
  organizationId: string;
  role: UserRole;
}

// Hardcoded development user. Only ever returned outside production.
const DEV_SESSION_USER: SessionUser = {
  id: "dev-user-1",
  email: "dev@local",
  organizationId: "dev-org-1",
  role: "ADMIN",
};

const PRODUCTION_AUTH_NOT_CONFIGURED =
  "PRODUCTION_AUTH_NOT_CONFIGURED: real auth is not configured for this deploy. " +
  "Trust Gate ships a hardcoded ADMIN demo session that is only ever returned " +
  "when NODE_ENV is 'development' or 'test'. Wire a real session backend before " +
  "running Trust Gate in production.";

export async function getCurrentUser(): Promise<SessionUser | null> {
  if (process.env.NODE_ENV === "production") {
    // Loud, specific failure. We do not return null silently — that would
    // route every request to requireUser() throwing a generic UNAUTHENTICATED
    // and obscure the actual root cause from operators reading the logs.
    throw new Error(PRODUCTION_AUTH_NOT_CONFIGURED);
  }
  if (process.env.DEMO_AUTH_ENABLED === "false") {
    // Explicit opt-out for testing logged-out flows in dev.
    return null;
  }
  return DEV_SESSION_USER;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}
