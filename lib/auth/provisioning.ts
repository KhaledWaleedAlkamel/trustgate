// Pure helpers for provisioning login users. Kept separate from the CLI script
// and from Prisma so they can be unit-tested in isolation.

// Length beats complexity for password strength (NIST guidance). 12 is a sane
// floor for the small set of trusted, manually-provisioned accounts.
export const MIN_PASSWORD_LENGTH = 12;
// Upper bound guards scrypt against a pathologically large input (CPU/memory).
export const MAX_PASSWORD_LENGTH = 200;

/**
 * Canonical email form. Stored and compared lowercase + trimmed so that
 * "TrustGate@PDRY.me" and "trustgate@pdry.me" are the same account and login
 * works regardless of how the user types it.
 */
export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

/**
 * Returns an error message if the password is unacceptable, or null if it's OK.
 * (Returning a message rather than throwing keeps it easy to surface in a CLI
 * or, later, a login/provisioning form.)
 */
export function validatePasswordStrength(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Password must be at most ${MAX_PASSWORD_LENGTH} characters.`;
  }
  return null;
}
