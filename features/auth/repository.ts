// Data access for authentication. The only fields auth needs from a user — and
// notably the hashedPassword, which the rest of the app must never select.

import { prisma } from "@/lib/db/prisma";
import type { UserRole } from "@prisma/client";

export interface AuthUserRecord {
  id: string;
  email: string;
  organizationId: string;
  role: UserRole;
  hashedPassword: string | null;
}

export interface AuthRepository {
  findByEmail(email: string): Promise<AuthUserRecord | null>;
  findById(id: string): Promise<AuthUserRecord | null>;
}

const select = {
  id: true,
  email: true,
  organizationId: true,
  role: true,
  hashedPassword: true,
} as const;

export const prismaAuthRepository: AuthRepository = {
  findByEmail(email) {
    return prisma.user.findUnique({ where: { email }, select });
  },
  findById(id) {
    return prisma.user.findUnique({ where: { id }, select });
  },
};
