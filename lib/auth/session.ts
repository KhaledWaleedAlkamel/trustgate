// Session helper.
//
// Real auth (Step 6): getCurrentUser now reads a signed-cookie session
// (lib/auth/sessionToken.ts) and loads the matching user. The production safety
// gate is preserved in intent — the hardcoded demo admin is NEVER served in
// production — but it no longer throws on every request, because real auth now
// exists. It only throws if real auth is genuinely not configured (no
// SESSION_SECRET). In dev/test, the hardcoded demo user is still returned by
// default so existing pipeline tests and local work keep functioning; set
// DEMO_AUTH_ENABLED=false to exercise the real login flow locally.

import {
  createSessionToken,
  readSessionToken,
  SESSION_TTL_SECONDS,
} from "./sessionToken";
import { authService } from "@/features/auth/service";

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

const SESSION_COOKIE = "tg_session";

const PRODUCTION_AUTH_NOT_CONFIGURED =
  "PRODUCTION_AUTH_NOT_CONFIGURED: SESSION_SECRET is missing, so signed-cookie " +
  "sessions cannot be verified. Real auth is not configured for this deploy.";

// next/headers is imported dynamically and guarded so this module stays
// importable in plain unit tests (which have no request scope). Outside a
// request, cookie access simply yields nothing and callers fall back as usual.
async function getCookie(name: string): Promise<string | undefined> {
  try {
    const { cookies } = await import("next/headers");
    return cookies().get(name)?.value;
  } catch {
    return undefined;
  }
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const secret = process.env.SESSION_SECRET;

  // 1. Real signed-cookie session — the primary path in every environment.
  const token = await getCookie(SESSION_COOKIE);
  if (token && secret) {
    const parsed = readSessionToken(token, secret);
    if (parsed) {
      const user = await authService.getUserById(parsed.userId);
      if (user) return user;
    }
  }

  // 2. No valid session.
  if (process.env.NODE_ENV === "production") {
    // Safety gate, preserved: refuse loudly only if real auth isn't actually
    // configured. With a secret present, an anonymous request just has no user
    // and the caller redirects to /login. We NEVER serve the demo admin here.
    if (!secret) throw new Error(PRODUCTION_AUTH_NOT_CONFIGURED);
    return null;
  }

  // 3. Dev/test convenience: hardcoded demo user unless explicitly disabled.
  if (process.env.DEMO_AUTH_ENABLED === "false") return null;
  return DEV_SESSION_USER;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}

// Issue a session cookie after a successful login. Called only from a server
// action (request scope), so the dynamic next/headers import resolves.
export async function createSession(userId: string): Promise<void> {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is required to create a session.");
  const { cookies } = await import("next/headers");
  cookies().set(SESSION_COOKIE, createSessionToken(userId, secret), {
    httpOnly: true, // JS in the browser cannot read it (XSS mitigation)
    secure: process.env.NODE_ENV === "production", // HTTPS-only in production
    sameSite: "lax", // not sent on cross-site POSTs (CSRF mitigation)
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const { cookies } = await import("next/headers");
  cookies().delete(SESSION_COOKIE);
}
