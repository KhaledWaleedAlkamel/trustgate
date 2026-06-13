"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { aiReviewService } from "./service";
import { safeAIReviewErrorMessage } from "./errors";

export async function runAIReviewAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = formData.get("reviewId");
  if (typeof id !== "string" || id.length === 0) return;
  try {
    await aiReviewService.runAIReviewForUser(user, id);
  } catch (error) {
    redirect(
      `/reviews/${id}?aiReviewError=${encodeURIComponent(
        safeAIReviewErrorMessage(error),
      )}`,
    );
  }
  redirect(`/reviews/${id}`);
}
