import "server-only";
import { db } from "@/lib/db";

// A parent can only see their own linked children, and not once the child is archived
export function findParentChild(parentId: string, clientId: string) {
  return db.client.findFirst({
    where: { id: clientId, archivedAt: null, parents: { some: { parentId } } },
    select: { id: true, firstName: true, lastName: true },
  });
}

// Children for the parent home, each with the supplies to bring (Low/Out)
export function listParentChildren(parentId: string) {
  return db.client.findMany({
    where: { archivedAt: null, parents: { some: { parentId } } },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      supplies: {
        where: { status: { not: "OK" } },
        select: { name: true, status: true },
        orderBy: { name: "asc" },
      },
    },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
  });
}
