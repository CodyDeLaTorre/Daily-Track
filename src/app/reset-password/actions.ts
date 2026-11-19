"use server";

import { resetPassword } from "@/lib/auth/password-reset";
import { deleteCurrentSession } from "@/lib/auth/session";

export type ResetPasswordState = { error: string } | { done: true } | undefined;

export async function submitNewPassword(
  _prev: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");

  if (password.length < 8) return { error: "Use at least 8 characters." };
  if (Buffer.byteLength(password) > 72) return { error: "That password is too long." };
  if (password !== confirm) return { error: "The passwords don't match." };

  const ok = await resetPassword(token, password);
  if (!ok) return { error: "This link has expired or was already used. Request a new one." };

  // Whoever was signed in on this browser is logged out, so "Sign in" starts fresh
  await deleteCurrentSession();
  return { done: true };
}
