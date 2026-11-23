import "server-only";
import { db } from "@/lib/db";
import { recordAudit } from "@/lib/audit";
import { cleanSupplyName, SUPPLY_NAME_MAX, type SupplyResult } from "@/lib/supplies";

const MAX_ITEMS = 30;

// Shared by RBTs and admins. No access check: the caller decides who may change this child's list
export async function addSupplyItem(actorId: string, clientId: string, rawName: unknown): Promise<SupplyResult> {
  const name = cleanSupplyName(rawName);
  if (!name) return { error: `Enter a name up to ${SUPPLY_NAME_MAX} characters.` };

  const existing = await db.supply.findMany({ where: { clientId }, select: { name: true } });
  // The unique index is case-sensitive, but "wipes" and "Wipes" are the same item to people
  const duplicate = existing.find((supply) => supply.name.toLowerCase() === name.toLowerCase());
  if (duplicate) return { error: `${duplicate.name} is already on the list.` };
  if (existing.length >= MAX_ITEMS) return { error: `The list can have up to ${MAX_ITEMS} items.` };

  await db.supply.create({ data: { clientId, name, updatedById: actorId } });
  await recordAudit(actorId, "supply.add", clientId, name);
  return { ok: true };
}

export async function removeSupplyItem(actorId: string, clientId: string, supplyId: string) {
  const supply = await db.supply.findFirst({ where: { id: supplyId, clientId }, select: { name: true } });
  if (!supply) return;

  const { count } = await db.supply.deleteMany({ where: { id: supplyId, clientId } });
  if (count > 0) await recordAudit(actorId, "supply.remove", clientId, supply.name);
}
