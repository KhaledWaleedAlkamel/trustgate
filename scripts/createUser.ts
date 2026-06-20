// Manually provision a login user (there is no public sign-up).
//
// Usage:
//   npm run user:create -- <email> [--role=ADMIN] [--name="Full Name"] [--org=<slug>]
//
// You will be prompted for the password (hidden, typed twice). The password is
// never passed as an argument, never echoed, never logged, and never stored in
// plaintext — only its scrypt hash is saved. Re-running for an existing email
// resets that user's password (handy if you get locked out).

import { PrismaClient, type UserRole } from "@prisma/client";
import readline from "node:readline";
import { Writable } from "node:stream";
import { hashPassword } from "@/lib/auth/password";
import {
  normalizeEmail,
  validatePasswordStrength,
} from "@/lib/auth/provisioning";

const VALID_ROLES: UserRole[] = ["ADMIN", "REVIEWER", "CONTRIBUTOR", "VIEWER"];

const prisma = new PrismaClient();

// One readline interface for the whole session, with a mutable output stream so
// we can hide the password as it's typed. Using a single interface avoids the
// "second prompt never reads stdin" bug you get from re-creating readline.
let muted = false;
const maskedOut = new Writable({
  write(chunk, _enc, cb) {
    if (!muted) process.stdout.write(chunk);
    cb();
  },
});
const rl = readline.createInterface({
  input: process.stdin,
  output: maskedOut,
  terminal: Boolean(process.stdin.isTTY),
});

function ask(query: string, hidden = false): Promise<string> {
  return new Promise((resolve) => {
    muted = false;
    process.stdout.write(query); // prompt is always visible
    muted = hidden; // mute the echo of the secret while it's typed
    rl.question("", (answer) => {
      muted = false;
      if (hidden) process.stdout.write("\n");
      resolve(answer);
    });
  });
}

function getFlag(name: string): string | undefined {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : undefined;
}

async function main(): Promise<void> {
  const emailArg = process.argv[2];
  if (!emailArg || emailArg.startsWith("--")) {
    console.error(
      'Usage: npm run user:create -- <email> [--role=ADMIN] [--name="Full Name"] [--org=<slug>]',
    );
    process.exit(1);
  }

  const email = normalizeEmail(emailArg);
  const roleArg = (getFlag("role") ?? "ADMIN").toUpperCase() as UserRole;
  if (!VALID_ROLES.includes(roleArg)) {
    console.error(`Invalid role "${roleArg}". One of: ${VALID_ROLES.join(", ")}`);
    process.exit(1);
  }
  const name = getFlag("name") ?? null;
  const orgSlug = getFlag("org");

  // Resolve the target organization. Default to the single existing org so the
  // new admin immediately sees all current data; require --org if ambiguous.
  const orgs = await prisma.organization.findMany({
    orderBy: { createdAt: "asc" },
  });
  if (orgs.length === 0) {
    console.error("No organization exists yet. Run `npm run db:seed` first.");
    process.exit(1);
  }
  let org = orgs[0];
  if (orgSlug) {
    const match = orgs.find((o) => o.slug === orgSlug);
    if (!match) {
      console.error(
        `No org with slug "${orgSlug}". Available: ${orgs.map((o) => o.slug).join(", ")}`,
      );
      process.exit(1);
    }
    org = match;
  } else if (orgs.length > 1) {
    console.error(
      `Multiple organizations exist — pass --org=<slug>. Available: ${orgs
        .map((o) => o.slug)
        .join(", ")}`,
    );
    process.exit(1);
  }

  // Password: prompted, hidden, confirmed.
  const password = await ask(`Password for ${email}: `, true);
  const strengthError = validatePasswordStrength(password);
  if (strengthError) {
    console.error(strengthError);
    process.exit(1);
  }
  const confirm = await ask("Confirm password: ", true);
  if (password !== confirm) {
    console.error("Passwords did not match.");
    process.exit(1);
  }

  const hashedPassword = await hashPassword(password);

  const user = await prisma.user.upsert({
    where: { email },
    update: { hashedPassword, role: roleArg, ...(name ? { name } : {}) },
    create: {
      email,
      hashedPassword,
      role: roleArg,
      organizationId: org.id,
      name,
    },
  });

  console.log(
    `\n✅ ${user.email} (${user.role}) is ready in organization "${org.name}" (${org.slug}). You can now log in.`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    rl.close();
    await prisma.$disconnect();
  });
