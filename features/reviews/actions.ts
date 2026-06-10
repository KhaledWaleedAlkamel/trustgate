"use server";

// Server actions for the reviews feature.
// Every action: requireUser() → role check (in service) → Zod-validated input →
// repository write → audit log → redirect.

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { reviewsService } from "./service";

function getString(formData: FormData, key: string): string | undefined {
  const v = formData.get(key);
  if (typeof v !== "string") return undefined;
  const trimmed = v.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export async function createReviewRequestAction(formData: FormData): Promise<void> {
  const user = await requireUser();

  const input = {
    title: getString(formData, "title") ?? "",
    mode: getString(formData, "mode") ?? "",
    audience: getString(formData, "audience"),
    riskTolerance: getString(formData, "riskTolerance"),
    inputText: getString(formData, "inputText") ?? "",
  };

  const created = await reviewsService.createReviewRequest(user, input);
  redirect(`/reviews/${created.id}`);
}

export async function analyzeReviewAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = getString(formData, "reviewId");
  if (!id) return;
  await reviewsService.analyzeReviewForUser(user, id);
  redirect(`/reviews/${id}`);
}
