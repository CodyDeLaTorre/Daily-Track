import "server-only";
import { db } from "@/lib/db";
import { todayRange } from "@/lib/time";

// An RBT can only see or log for active children assigned to them
export function findAssignedClient(rbtId: string, clientId: string) {
  return db.client.findFirst({
    where: { id: clientId, archivedAt: null, rbtAssignments: { some: { rbtId } } },
    select: { id: true, firstName: true, lastName: true },
  });
}

// The one rule for "can I change this entry?": your own, from today, for an active child assigned to you
export function findEditableEntry(rbtId: string, clientId: string, entryId: string) {
  const { start, end } = todayRange();
  return db.logEntry.findFirst({
    where: {
      id: entryId,
      clientId,
      authorId: rbtId,
      deletedAt: null,
      occurredAt: { gte: start, lt: end },
      client: { archivedAt: null, rbtAssignments: { some: { rbtId } } },
    },
  });
}

// Today's nap that hasn't ended yet. No access check: call findAssignedClient first
export function findOpenNap(clientId: string) {
  const { start, end } = todayRange();
  return db.logEntry.findFirst({
    where: {
      clientId,
      type: "NAP",
      napEndedAt: null,
      deletedAt: null,
      occurredAt: { gte: start, lt: end },
    },
    select: { id: true, occurredAt: true },
    orderBy: { occurredAt: "desc" },
  });
}
