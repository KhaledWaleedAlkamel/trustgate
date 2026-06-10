"use server";

// Server action: recordDecisionAction.
// Server-side authorized (role + status guards live in the service). The
// action is the thin form adapter: it pulls form fields, hands them to the
// service, and redirects on success. It never sets ReviewRequest.finalDecision
// itself — only the service does, after the human reviewer/admin gate.

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { approvalsService } from "./service";

function getString(formData: FormData, key: string): string | undefined {
  const v = formData.get(key);
  if (typeof v !== "string") return undefined;
  const trimmed = v.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export async function recordDecisionAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const reviewRequestId = getString(formData, "reviewRequestId");
  if (!reviewRequestId) return;

  await approvalsService.recordDecision(user, {
    reviewRequestId,
    finalDecision: getString(formData, "finalDecision"),
    reviewerNote: getString(formData, "reviewerNote"),
  });

  redirect(`/reviews/${reviewRequestId}`);
}
