"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/guards";
import { DEFAULT_SUPPLIES } from "@/lib/supplies";

export type CreateClientState =
  | { error: string; values: { firstName: string; lastName: string } }
  | undefined;

export async function createClient(
  _prev: CreateClientState,
  formData: FormData,
): Promise<CreateClientState> {
  await requireRole("ADMIN");

  const firstName = String(formData.get("firstName") ?? "").trim();
  const lastName = String(formData.get("lastName") ?? "").trim();
  if (!firstName || !lastName) {
    return { error: "Enter a first and last name.", values: { firstName, lastName } };
  }

  await db.client.create({
    data: {
      firstName,
      lastName,
      supplies: { create: DEFAULT_SUPPLIES.map((name) => ({ name })) },
    },
  });
  redirect("/admin/clients");
}

export async function setClientArchived(clientId: string, archived: boolean) {
  await requireRole("ADMIN");
  await db.client.updateMany({
    where: { id: clientId },
    data: { archivedAt: archived ? new Date() : null },
  });
  refresh();
}
