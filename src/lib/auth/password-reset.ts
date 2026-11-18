import "server-only";
import { db } from "@/lib/db";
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
