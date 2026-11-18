import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "@/lib/db";

const SESSION_COOKIE = "dt_session";
const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes
const MAX_SESSION_MS = 12 * 60 * 60 * 1000; // 12 hours

function generateToken() {
  return randomBytes(32).toString("base64url");
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string) {
  await db.session.deleteMany({
    where: {
      userId,
      OR: [
        { expiresAt: { lt: new Date() } },
        { lastActiveAt: { lt: new Date(Date.now() - IDLE_TIMEOUT_MS) } },
      ],
    },
  });

  const token = generateToken();
  const expiresAt = new Date(Date.now() + MAX_SESSION_MS);

  await db.session.create({
    data: { id: hashToken(token), userId, expiresAt },
  });

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export const getCurrentSession = cache(async () => {
  await connection();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { id: hashToken(token) },
    include: { user: { select: { id: true, name: true, email: true, role: true, isActive: true } } },
  });
  if (!session) return null;

  const now = Date.now();
  const idle = now - session.lastActiveAt.getTime() > IDLE_TIMEOUT_MS;
  const expired = now >= session.expiresAt.getTime();

  if (idle || expired || !session.user.isActive) {
    await db.session.deleteMany({ where: { id: session.id } });
    return null;
  }

  await db.session.updateMany({
    where: { id: session.id },
    data: { lastActiveAt: new Date(now) },
  });

  return { id: session.id, user: session.user };
});

export async function deleteCurrentSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) {
    await db.session.deleteMany({ where: { id: hashToken(token) } });
  }
  cookieStore.delete(SESSION_COOKIE);
}
