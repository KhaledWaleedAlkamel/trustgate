// Signed-cookie session token (Step 5).
//
// A token is `<payload>.<signature>` where:
//   - payload   = base64url(JSON({ userId, exp }))  — exp is a unix timestamp (s)
//   - signature = base64url(HMAC-SHA256(payload, SESSION_SECRET))
//
// The signature is what makes it tamper-proof: the server can verify it was the
// one who issued the token, without storing anything. The SESSION_SECRET never
// leaves the server. These functions are pure (the clock and secret are passed
// in) so they're easy to unit-test; the thin wrappers that read SESSION_SECRET
// and the real clock live in lib/auth/session.ts.

import { createHmac, timingSafeEqual } from "node:crypto";

// 7 days. "Short-lived" per the security baseline; long enough that a trusted
// internal user isn't re-logging-in constantly.
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

interface SessionPayload {
  userId: string;
  exp: number;
}

function sign(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body).digest("base64url");
}

export function createSessionToken(
  userId: string,
  secret: string,
  opts: { ttlSeconds?: number; nowSeconds?: number } = {},
): string {
  const now = opts.nowSeconds ?? Math.floor(Date.now() / 1000);
  const exp = now + (opts.ttlSeconds ?? SESSION_TTL_SECONDS);
  const body = Buffer.from(JSON.stringify({ userId, exp })).toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

export function readSessionToken(
  token: string,
  secret: string,
  opts: { nowSeconds?: number } = {},
): { userId: string } | null {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, providedSig] = parts;
  if (!body || !providedSig) return null;

  // Constant-time signature comparison to avoid timing side-channels.
  const expected = Buffer.from(sign(body, secret), "utf8");
  const provided = Buffer.from(providedSig, "utf8");
  if (
    expected.length !== provided.length ||
    !timingSafeEqual(expected, provided)
  ) {
    return null;
  }

  let payload: SessionPayload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (
    !payload ||
    typeof payload.userId !== "string" ||
    typeof payload.exp !== "number"
  ) {
    return null;
  }

  const now = opts.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (payload.exp <= now) return null;

  return { userId: payload.userId };
}
