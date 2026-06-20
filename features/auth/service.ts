// Authentication service: the security-critical credential check, isolated from
// HTTP/cookies so it can be unit-tested with a fake repository.

import { verifyPassword } from "@/lib/auth/password";
import { normalizeEmail } from "@/lib/auth/provisioning";
import type { SessionUser } from "@/lib/auth/session";
import {
  prismaAuthRepository,
  type AuthRepository,
  type AuthUserRecord,
} from "./repository";

function toSessionUser(u: AuthUserRecord): SessionUser {
  return {
    id: u.id,
    email: u.email,
    organizationId: u.organizationId,
    role: u.role,
  };
}

export function makeAuthService(repo: AuthRepository) {
  return {
    /**
     * Returns the SessionUser if the email+password are correct, else null.
     * Returns the SAME null for "no such user", "no password set", and "wrong
     * password" — callers must not reveal which, to avoid user enumeration.
     */
    async verifyCredentials(
      emailRaw: string,
      password: string,
    ): Promise<SessionUser | null> {
      const email = normalizeEmail(emailRaw);
      const user = await repo.findByEmail(email);
      if (!user || !user.hashedPassword) return null;
      const ok = await verifyPassword(password, user.hashedPassword);
      return ok ? toSessionUser(user) : null;
    },

    /** Load a user by id (used when restoring a session from its cookie). */
    async getUserById(id: string): Promise<SessionUser | null> {
      const user = await repo.findById(id);
      return user ? toSessionUser(user) : null;
    },
  };
}

export const authService = makeAuthService(prismaAuthRepository);
