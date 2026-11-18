import "server-only";
import { redirect } from "next/navigation";
import type { Role } from "@/generated/prisma/client";
import { getCurrentSession } from "./session";

export function homePathFor(role: Role) {
  switch (role) {
    case "RBT":
      return "/rbt";
    case "PARENT":
      return "/parent";
    case "ADMIN":
      return "/admin";
  }
}

export async function requireUser() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  return session.user;
}

export async function requireRole(role: Role) {
  const user = await requireUser();
  if (user.role !== role) redirect(homePathFor(user.role));
  return user;
}
