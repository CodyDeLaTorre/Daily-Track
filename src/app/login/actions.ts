"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { homePathFor } from "@/lib/auth/guards";

export type LoginState = { error: string; email: string } | undefined;

const INVALID_LOGIN = "Email or password is incorrect.";
// bcrypt hash of a random throwaway string, checked when the email doesn't exist
// so unknown emails take as long as wrong passwords
const DUMMY_HASH = "$2b$12$Jo.q6.bM.57t8WuQkwds2eIe.1V392koxyX0x6EZPrRFRu7Jzo9Le";

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Enter your email and password.", email };
  }
  if (Buffer.byteLength(password) > 72) {
    return { error: INVALID_LOGIN, email };
  }

  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true, isActive: true, role: true },
  });
  const passwordOk = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !passwordOk || !user.isActive) {
    return { error: INVALID_LOGIN, email };
  }

  await createSession(user.id);
  redirect(homePathFor(user.role));
}
