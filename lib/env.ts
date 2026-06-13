import { z } from "zod";

const envSchema = z
  .object({
    DATABASE_URL: z.string().url(),
    ALLOWED_ORIGINS: z.string().default(""),
    SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    // Demo session toggle. Optional. Only allowed to be "true" outside of
    // production. Treated as a string so a misconfigured deploy that sets the
    // value via shell vars cannot accidentally coerce a boolean.
    DEMO_AUTH_ENABLED: z.enum(["true", "false"]).optional(),
    AI_MODE: z.enum(["mock", "openai", "deepseek"]).default("mock"),
    OPENAI_API_KEY: z.string().optional(),
    OPENAI_MODEL: z.string().min(1).default("gpt-4o-mini"),
    DEEPSEEK_API_KEY: z.string().optional(),
    DEEPSEEK_MODEL: z.string().min(1).default("deepseek-chat"),
    DEEPSEEK_BASE_URL: z.string().url().default("https://api.deepseek.com"),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === "production" && data.DEMO_AUTH_ENABLED === "true") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["DEMO_AUTH_ENABLED"],
        message:
          "DEMO_AUTH_ENABLED='true' is refused when NODE_ENV='production'. " +
          "Demo auth ships a hardcoded ADMIN session and must never run in production. " +
          "Unset it or set it to 'false', and wire real auth before deploying.",
      });
    }
    if (data.AI_MODE === "openai" && !data.OPENAI_API_KEY) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["OPENAI_API_KEY"],
        message:
          "OPENAI_API_KEY is required when AI_MODE='openai'. Set it server-side in .env.local and never commit API keys.",
      });
    }
    if (data.AI_MODE === "deepseek" && !data.DEEPSEEK_API_KEY) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["DEEPSEEK_API_KEY"],
        message:
          "DEEPSEEK_API_KEY is required when AI_MODE='deepseek'. Set it server-side in .env.local and never commit API keys.",
      });
    }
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
