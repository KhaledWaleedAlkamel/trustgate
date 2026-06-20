import { z } from "zod";

// Login input validation (security baseline item 4: all action inputs through
// Zod). We do NOT enforce password *strength* here — that's a provisioning-time
// concern (lib/auth/provisioning.ts). At login we only require non-empty, sane
// bounds; strength rules would also leak policy and waste a hash on junk.
export const loginSchema = z.object({
  email: z.string().min(1).max(320),
  password: z.string().min(1).max(200),
});

export type LoginInput = z.infer<typeof loginSchema>;
