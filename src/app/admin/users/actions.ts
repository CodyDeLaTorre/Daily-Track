"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { Role } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { appUrl, sendEmail } from "@/lib/email";
import { requireRole } from "@/lib/auth/guards";
import { hashPassword } from "@/lib/auth/password";
import { createPasswordResetToken } from "@/lib/auth/password-reset";
import { recordAudit } from "@/lib/audit";
import { generateToken } from "@/lib/auth/tokens";

export type CreateUserState =
  | { error: string; values: { name: string; email: string; role: string } }
  | undefined;

export async function createUser(
  _prev: CreateUserState,
  formData: FormData,
): Promise<CreateUserState> {
  const admin = await requireRole("ADMIN");

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "");
  const values = { name, email, role };

  if (!name || !email) return { error: "Enter a name and email.", values };
  if (!isEmail(email)) return { error: "Enter a valid email address.", values };
  if (!isRole(role)) return { error: "Choose a role.", values };

  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return { error: "An account with that email already exists.", values };

  // Random password nobody knows, so the account can't be used until the invite is
  const user = await db.user.create({
    data: { name, email, role, passwordHash: await hashPassword(generateToken()) },
  });

  await recordAudit(admin.id, "user.create", user.id, role);

  const token = await createPasswordResetToken(user.id, "INVITE");
  await sendEmail({
    to: email,
    subject: "You're invited to DailyTrack",
    text:
      `Hi ${name}, an account has been created for you.\n\n` +
      `Set your password here:\n\n${appUrl(`/reset-password?token=${token}`)}\n\n` +
      "This link expires in 72 hours.",
  });

  redirect("/admin/users");
}

export async function setUserActive(userId: string, isActive: boolean) {
  const admin = await requireRole("ADMIN");
  if (userId === admin.id) return; // can't lock yourself out

  const { count } = await db.user.updateMany({ where: { id: userId }, data: { isActive } });
  if (count === 0) return;
  if (!isActive) {
    await db.session.deleteMany({ where: { userId } });
  }
  await recordAudit(admin.id, isActive ? "user.activate" : "user.deactivate", userId);
  refresh();
}

function isRole(value: string): value is Role {
  return Object.values(Role).includes(value as Role);
}

// Loose on purpose: something@something.something, no spaces, within the email length limit
function isEmail(value: string) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
