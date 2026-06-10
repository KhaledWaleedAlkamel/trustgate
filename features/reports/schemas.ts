import { z } from "zod";

// Reports are read-only and identified by an existing review id. The only
// input we validate is the review id itself; report generation creates no
// new persistent state.
export const GetReportSchema = z.object({
  reviewRequestId: z.string().min(1),
});

export type GetReportInput = z.infer<typeof GetReportSchema>;
