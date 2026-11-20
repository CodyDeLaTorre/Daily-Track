import "server-only";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { hashPassword } from "./password";
import { generateToken, hashToken } from "./tokens";

export const RESET_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes
export const INVITE_TOKEN_TTL_MS = 72 * 60 * 60 * 1000; // 72 hours

export async function createPasswordResetToken(userId: string, ttlMs = RESET_TOKEN_TTL_MS) {
  await db.passwordResetToken.deleteMany({ where: { userId, usedAt: null } });

  const token = generateToken();
  await db.passwordResetToken.create({
    data: {
      tokenHash: hashToken(token),
      userId,
      expiresAt: new Date(Date.now() + ttlMs),
    },
  });
  return token;
}

function validTokenWhere(token: string) {
  return {
    tokenHash: hashToken(token),
    usedAt: null,
    expiresAt: { gt: new Date() },
    user: { isActive: true },
  };
}

export async function isResetTokenValid(token: string) {
  await connection();
  const count = await db.passwordResetToken.count({ where: validTokenWhere(token) });
  return count > 0;
}

export async function resetPassword(token: string, newPassword: string) {
  // Cheap check first so a bad token can't make the server run bcrypt;
  // the transaction below still claims the token so it can only be used once
  if (!(await db.passwordResetToken.count({ where: validTokenWhere(token) }))) return false;
  const passwordHash = await hashPassword(newPassword);

  return db.$transaction(async (tx) => {
    const claimed = await tx.passwordResetToken.updateMany({
      where: validTokenWhere(token),
      data: { usedAt: new Date() },
    });
    if (claimed.count === 0) return false;

    const { userId } = await tx.passwordResetToken.findUniqueOrThrow({
      where: { tokenHash: hashToken(token) },
      select: { userId: true },
    });
    await tx.user.update({ where: { id: userId }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId } });
    return true;
  });
}
