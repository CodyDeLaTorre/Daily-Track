"use server";

import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { createPasswordResetToken } from "@/lib/auth/password-reset";

export type ForgotPasswordState = { message: string } | undefined;

const LINK_SENT =
  "If an account exists for that email, we've sent a link to reset your password. It expires in 30 minutes.";

export async function requestPasswordReset(
  _prev: ForgotPasswordState,
  formData: FormData,
): Promise<ForgotPasswordState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email) return { message: "Enter your email address." };

  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, isActive: true },
  });

  if (user?.isActive) {
    const appUrl = process.env.APP_URL;
    if (!appUrl) throw new Error("APP_URL is not set.");

    const token = await createPasswordResetToken(user.id);
    await sendEmail({
      to: email,
      subject: "Reset your DailyTrack password",
      text:
        `Use this link to set a new password:\n\n${appUrl}/reset-password?token=${token}\n\n` +
        "It expires in 30 minutes. If you didn't ask for this, you can ignore this email.",
    });
  }

  return { message: LINK_SENT };
}
