"use server";

// Server actions for login + logout. Thin adapters: validate input, ask the
// service to check credentials, set/clear the session cookie, redirect.

import { redirect } from "next/navigation";
import { loginSchema } from "./schemas";
import { authService } from "./service";
import { createSession, destroySession } from "@/lib/auth/session";

export async function loginAction(formData: FormData): Promise<void> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  // One generic failure for bad input OR wrong credentials — never reveal which,
  // and never reveal whether the email exists (no user enumeration).
  if (!parsed.success) redirect("/login?error=1");

  const user = await authService.verifyCredentials(
    parsed.data.email,
    parsed.data.password,
  );
  if (!user) redirect("/login?error=1");

  await createSession(user.id);
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}
