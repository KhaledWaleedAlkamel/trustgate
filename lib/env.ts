import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  ALLOWED_ORIGINS: z.string().default(""),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  if (cached) return cached;
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    throw new Error(
      `Invalid environment configuration: ${parsed.error.issues.map((i) => i.path.join(".") + ": " + i.message).join("; ")}`,
    );
  }
  cached = parsed.data;
  return cached;
}

export function parseEnv(source: Record<string, unknown>) {
  return envSchema.safeParse(source);
}

export function resetEnvCacheForTests() {
  cached = null;
}
