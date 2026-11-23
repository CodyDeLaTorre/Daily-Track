"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { Role } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/guards";
import { recordAudit } from "@/lib/audit";
import { DEFAULT_SUPPLIES, type SupplyResult } from "@/lib/supplies";
import { addSupplyItem, removeSupplyItem } from "@/lib/supply-items";

export type CreateClientState =
  | { error: string; values: { firstName: string; lastName: string } }
  | undefined;

export async function createClient(
  _prev: CreateClientState,
  formData: FormData,
): Promise<CreateClientState> {
  const admin = await requireRole("ADMIN");

  const firstName = String(formData.get("firstName") ?? "").trim();
  const lastName = String(formData.get("lastName") ?? "").trim();
  if (!firstName || !lastName) {
    return { error: "Enter a first and last name.", values: { firstName, lastName } };
  }

  const client = await db.client.create({
    data: {
      firstName,
      lastName,
      supplies: { create: DEFAULT_SUPPLIES.map((name) => ({ name })) },
    },
    select: { id: true },
  });
  await recordAudit(admin.id, "client.create", client.id);
  redirect("/admin/clients");
}

export async function setClientArchived(clientId: string, archived: boolean) {
  const admin = await requireRole("ADMIN");
  const { count } = await db.client.updateMany({
    where: { id: clientId },
    data: { archivedAt: archived ? new Date() : null },
  });
  if (count > 0) await recordAudit(admin.id, archived ? "client.archive" : "client.unarchive", clientId);
  refresh();
}

export async function assignRbt(clientId: string, formData: FormData) {
  const admin = await requireRole("ADMIN");
  const rbtId = await activeUserId(formData, "RBT");
  if (!rbtId) return;

  await db.rbtAssignment.upsert({
    where: { clientId_rbtId: { clientId, rbtId } },
    create: { clientId, rbtId },
    update: {},
  });
  await recordAudit(admin.id, "rbt.assign", clientId, rbtId);
  refresh();
}

export async function unassignRbt(clientId: string, rbtId: string) {
  const admin = await requireRole("ADMIN");
  const { count } = await db.rbtAssignment.deleteMany({ where: { clientId, rbtId } });
  if (count > 0) await recordAudit(admin.id, "rbt.unassign", clientId, rbtId);
  refresh();
}

export async function linkParent(clientId: string, formData: FormData) {
  const admin = await requireRole("ADMIN");
  const parentId = await activeUserId(formData, "PARENT");
  if (!parentId) return;

  await db.clientParent.upsert({
    where: { clientId_parentId: { clientId, parentId } },
    create: { clientId, parentId },
    update: {},
  });
  await recordAudit(admin.id, "parent.link", clientId, parentId);
  refresh();
}

export async function unlinkParent(clientId: string, parentId: string) {
  const admin = await requireRole("ADMIN");
  const { count } = await db.clientParent.deleteMany({ where: { clientId, parentId } });
  if (count > 0) await recordAudit(admin.id, "parent.unlink", clientId, parentId);
  refresh();
}

// Admins manage which items are on the list; only RBTs set their status
export async function addClientSupply(clientId: string, name: unknown): Promise<SupplyResult> {
  const admin = await requireRole("ADMIN");
  const client = await db.client.findUnique({ where: { id: clientId }, select: { id: true } });
  if (!client) return { error: "This client no longer exists." };

  const result = await addSupplyItem(admin.id, clientId, name);
  if ("ok" in result) refresh();
  return result;
}

export async function removeClientSupply(clientId: string, supplyId: string) {
  const admin = await requireRole("ADMIN");
  await removeSupplyItem(admin.id, clientId, supplyId);
  refresh();
}

// The dropdown only lists active users of the right role, but the form can be faked, so check again
async function activeUserId(formData: FormData, role: Role) {
  const id = String(formData.get("userId") ?? "");
  const user = await db.user.findFirst({
    where: { id, role, isActive: true },
    select: { id: true },
  });
  return user?.id ?? null;
}
