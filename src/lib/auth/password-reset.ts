import "server-only";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { hashPassword } from "./password";
import { generateToken, hashToken } from "./tokens";

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes

export async function createPasswordResetToken(userId: string) {
  await db.passwordResetToken.deleteMany({ where: { userId, usedAt: null } });

  const token = generateToken();
  await db.passwordResetToken.create({
    data: {
      tokenHash: hashToken(token),
      userId,
      expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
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
