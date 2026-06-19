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

// The title is optional in the UI; derive a readable default from the content
// (first line, trimmed to 60 chars) so an untitled submission still gets a
// meaningful, schema-valid title.
function defaultReviewTitle(inputText: string): string {
  const firstLine = inputText.trim().split("\n")[0]?.trim() ?? "";
  const snippet = firstLine.slice(0, 60).trim();
  if (!snippet) return "Untitled review";
  return firstLine.length > 60 ? `${snippet}…` : snippet;
}

export async function createReviewRequestAction(formData: FormData): Promise<void> {
  const user = await requireUser();

  const inputText = getString(formData, "inputText") ?? "";
  const input = {
    title: getString(formData, "title") ?? defaultReviewTitle(inputText),
    mode: getString(formData, "mode") ?? "",
    audience: getString(formData, "audience"),
    riskTolerance: getString(formData, "riskTolerance"),
    inputText,
  };

  const created = await reviewsService.createReviewRequest(user, input);

  // Auto-analyze so a new review immediately surfaces across the app: it enters
  // the approval queue (status READY_FOR_REVIEW), updates the dashboard counts,
  // and logs a REVIEW_REQUEST_ANALYZED audit event (create already logged
  // REVIEW_REQUEST_CREATED). Best-effort — a failed analysis leaves a reviewable
  // DRAFT that the detail page can still analyze manually.
  try {
    await reviewsService.analyzeReviewForUser(user, created.id);
  } catch {
    // keep the DRAFT record; do not block creation on analysis failure.
  }

  redirect(`/reviews/${created.id}`);
}

// Connector from the /review page: turn the reviewed text into a
// persistent review record so it flows into the approval queue, dashboard, and
// audit log. Title is optional (derived from the content when blank); mode is
// the demo's public-claims review. Auto-analyzed like the standard create.
export async function createReviewFromDemoAction(formData: FormData): Promise<void> {
  const user = await requireUser();

  const inputText = getString(formData, "inputText") ?? "";
  if (!inputText) redirect("/review");

  const created = await reviewsService.createReviewRequest(user, {
    title: getString(formData, "title") ?? defaultReviewTitle(inputText),
    mode: "PUBLIC_CLAIMS_REVIEW",
    inputText,
  });

  try {
    await reviewsService.analyzeReviewForUser(user, created.id);
  } catch {
    // keep the DRAFT record; the detail page can still analyze manually.
  }

  redirect(`/reviews/${created.id}`);
}

export async function analyzeReviewAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = getString(formData, "reviewId");
  if (!id) return;
  await reviewsService.analyzeReviewForUser(user, id);
  redirect(`/reviews/${id}`);
}
