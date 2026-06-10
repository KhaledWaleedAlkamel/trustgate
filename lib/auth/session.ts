// Session helper.
//
// TODO(pilot-blocker): Replace this development-only session with a real auth backend
// (signed httpOnly cookie, rotated session secret, CSRF-safe). Do not ship to pilot
// users until requireUser() resolves from a real signed session.

export type UserRole = "ADMIN" | "REVIEWER" | "CONTRIBUTOR" | "VIEWER";

export interface SessionUser {
  id: string;
  email: string;
  organizationId: string;
  role: UserRole;
}

// Hardcoded development user so pages can render against a seeded org during Step 4.
// This is gated: production builds refuse to return this user.
const DEV_SESSION_USER: SessionUser = {
  id: "dev-user-1",
  email: "dev@local",
  organizationId: "dev-org-1",
  role: "ADMIN",
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  if (process.env.NODE_ENV === "production") return null;
  return DEV_SESSION_USER;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}
