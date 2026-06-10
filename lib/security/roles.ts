import type { SessionUser, UserRole } from "@/lib/auth/session";

// Role hierarchy: higher number = more privilege. ADMIN can do anything REVIEWER can, etc.
const RANK: Record<UserRole, number> = {
  VIEWER: 0,
  CONTRIBUTOR: 1,
  REVIEWER: 2,
  ADMIN: 3,
};

export function hasRole(user: Pick<SessionUser, "role">, allowed: UserRole[]): boolean {
  return allowed.includes(user.role);
}

export function hasAtLeastRole(
  user: Pick<SessionUser, "role">,
  minimum: UserRole,
): boolean {
  return RANK[user.role] >= RANK[minimum];
}

export function assertRole(user: Pick<SessionUser, "role">, allowed: UserRole[]): void {
  if (!hasRole(user, allowed)) throw new Error("FORBIDDEN_ROLE");
}
