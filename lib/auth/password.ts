// Password hashing with Node's built-in scrypt — no external dependencies.
//
// We never store plaintext passwords. We store a one-way, salted, memory-hard
// hash. The salt makes identical passwords hash differently (defeats rainbow
// tables); scrypt's cost makes brute-forcing guesses expensive.
//
// Stored format (one string, self-describing so cost can be raised later):
//   scrypt$<N>$<r>$<p>$<saltHex>$<hashHex>

import {
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual,
  type ScryptOptions,
} from "node:crypto";

// Promise wrapper around scrypt. We write it by hand (rather than util.promisify)
// because promisify only exposes the 3-arg overload, and we need to pass cost
// options as the 4th argument.
function scrypt(
  password: string,
  salt: Buffer,
  keylen: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCb(password, salt, keylen, options, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

// scrypt cost parameters. N must be a power of two; higher N = slower + more
// memory = harder to brute force. r=8, p=1 are the standard values. ~16 MB of
// memory per hash at N=2^14, comfortable on the 2 GB server.
const N = 16384; // 2^14 CPU/memory cost factor
const R = 8;
const P = 1;
const KEY_LEN = 64;
const SALT_BYTES = 16;
// Cap scrypt's memory so a hostile/oversized stored param can't try to allocate
// unbounded memory during verify. 256 MB is far above our own cost.
const MAX_MEM = 256 * 1024 * 1024;

export async function hashPassword(plain: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const derived = (await scrypt(plain, salt, KEY_LEN, {
    N,
    r: R,
    p: P,
    maxmem: MAX_MEM,
  })) as Buffer;
  return `scrypt$${N}$${R}$${P}$${salt.toString("hex")}$${derived.toString("hex")}`;
}

export async function verifyPassword(
  plain: string,
  stored: string,
): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;

  const [, nStr, rStr, pStr, saltHex, hashHex] = parts;
  const n = Number(nStr);
  const r = Number(rStr);
  const p = Number(pStr);
  if (!Number.isInteger(n) || !Number.isInteger(r) || !Number.isInteger(p)) {
    return false;
  }

  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  // Buffer.from with invalid hex yields a short/empty buffer; reject those.
  if (salt.length !== SALT_BYTES || expected.length === 0) return false;

  let derived: Buffer;
  try {
    derived = (await scrypt(plain, salt, expected.length, {
      N: n,
      r,
      p,
      maxmem: MAX_MEM,
    })) as Buffer;
  } catch {
    // e.g. invalid params (N not a power of two) — treat as a failed match.
    return false;
  }

  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}
