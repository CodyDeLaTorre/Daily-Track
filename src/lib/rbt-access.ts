import "server-only";
import { db } from "@/lib/db";

// An RBT can only see or log for active children assigned to them
export function findAssignedClient(rbtId: string, clientId: string) {
  return db.client.findFirst({
    where: { id: clientId, archivedAt: null, rbtAssignments: { some: { rbtId } } },
    select: { id: true, firstName: true, lastName: true },
  });
}
