import "server-only";
import { db } from "@/lib/db";

export type AuditAction =
  | "user.create"
  | "user.activate"
  | "user.deactivate"
  | "client.create"
  | "client.archive"
  | "client.unarchive"
  | "rbt.assign"
  | "rbt.unassign"
  | "parent.link"
  | "parent.unlink"
  | "entry.edit"
  | "entry.delete"
  | "supply.add"
  | "supply.remove";

// Answers "who changed this, and when" for admin actions and entry edits/deletes;
// rows are never edited or deleted
export async function recordAudit(actorId: string, action: AuditAction, targetId: string, detail?: string) {
  await db.auditEvent.create({ data: { actorId, action, targetId, detail } });
}
