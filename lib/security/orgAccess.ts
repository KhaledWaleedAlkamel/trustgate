import type { SessionUser } from "@/lib/auth/session";

// Organization isolation gate. Every server action / route handler that touches
// org-scoped data must call assertOrgAccess(user, resource.organizationId).
// Cross-org access throws NOT_FOUND (not FORBIDDEN) so we don't leak existence.

export class NotFoundError extends Error {
  constructor() {
    super("NOT_FOUND");
    this.name = "NotFoundError";
  }
}

export function canAccessOrg(
  user: Pick<SessionUser, "organizationId">,
  resourceOrgId: string,
): boolean {
  return user.organizationId === resourceOrgId;
}

export function assertOrgAccess(
  user: Pick<SessionUser, "organizationId">,
  resourceOrgId: string,
): void {
  if (!canAccessOrg(user, resourceOrgId)) throw new NotFoundError();
}
