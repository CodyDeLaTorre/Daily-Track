"use server";

import { refresh } from "next/cache";
import type { SupplyStatus } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/guards";
import { findAssignedClient } from "@/lib/rbt-access";
import { isSupplyStatus, type SupplyResult } from "@/lib/supplies";
import { addSupplyItem, removeSupplyItem } from "@/lib/supply-items";

const CANT_CHANGE = "You can't change this list.";

// Returns the old status so the toast's Undo can put it back
export async function setSupplyStatus(
  clientId: string,
  supplyId: string,
  status: unknown,
): Promise<{ previous: SupplyStatus } | { error: string }> {
  const user = await requireRole("RBT");
  if (!isSupplyStatus(status) || !(await findAssignedClient(user.id, clientId))) return { error: CANT_CHANGE };

  const supply = await db.supply.findFirst({ where: { id: supplyId, clientId }, select: { status: true } });
  if (!supply) return { error: CANT_CHANGE };

  await db.supply.updateMany({ where: { id: supplyId, clientId }, data: { status, updatedById: user.id } });
  refresh();
  return { previous: supply.status };
}

export async function addSupply(clientId: string, name: unknown): Promise<SupplyResult> {
  const user = await requireRole("RBT");
  if (!(await findAssignedClient(user.id, clientId))) return { error: CANT_CHANGE };

  const result = await addSupplyItem(user.id, clientId, name);
  if ("ok" in result) refresh();
  return result;
}

export async function removeSupply(clientId: string, supplyId: string) {
  const user = await requireRole("RBT");
  if (!(await findAssignedClient(user.id, clientId))) return;

  await removeSupplyItem(user.id, clientId, supplyId);
  refresh();
}
