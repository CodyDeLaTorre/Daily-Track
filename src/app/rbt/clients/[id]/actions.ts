"use server";

import { refresh } from "next/cache";
import { AmountEaten, MealType, ToiletResult } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/guards";
import { findAssignedClient } from "@/lib/rbt-access";
import { fromTimeInput } from "@/lib/time";

export type SaveResult = { entryId: string } | { error: string };

export type ToiletInput = {
  time: string;
  result: string;
  prompted: boolean;
  note: string;
};

export type MealInput = {
  time: string;
  mealType: string;
  amount: string;
  note: string;
};

const NOTE_MAX_LENGTH = 500;
// Allows for a phone clock that runs a little ahead of the server's
const FUTURE_LEEWAY_MS = 5 * 60_000;

export async function logToilet(clientId: string, input: ToiletInput): Promise<SaveResult> {
  const user = await requireRole("RBT");
  if (!(await findAssignedClient(user.id, clientId))) return { error: "You can't log for this child." };

  if (!isToiletResult(input.result)) return { error: "Pick a result." };
  const occurredAt = checkTime(input.time);
  if ("error" in occurredAt) return occurredAt;

  const entry = await db.logEntry.create({
    data: {
      type: "TOILET",
      clientId,
      authorId: user.id,
      occurredAt: occurredAt.date,
      toiletResult: input.result,
      toiletPrompted: input.prompted === true,
      note: cleanNote(input.note),
    },
    select: { id: true },
  });
  return { entryId: entry.id };
}

export async function logMeal(clientId: string, input: MealInput): Promise<SaveResult> {
  const user = await requireRole("RBT");
  if (!(await findAssignedClient(user.id, clientId))) return { error: "You can't log for this child." };

  if (!isMealType(input.mealType)) return { error: "Pick a meal." };
  if (!isAmountEaten(input.amount)) return { error: "Pick how much was eaten." };
  const occurredAt = checkTime(input.time);
  if ("error" in occurredAt) return occurredAt;

  const entry = await db.logEntry.create({
    data: {
      type: "MEAL",
      clientId,
      authorId: user.id,
      occurredAt: occurredAt.date,
      mealType: input.mealType,
      amountEaten: input.amount,
      note: cleanNote(input.note),
    },
    select: { id: true },
  });
  return { entryId: entry.id };
}

// Soft delete: the row stays for the record, every screen filters out deletedAt
export async function deleteEntry(clientId: string, entryId: string) {
  const user = await requireRole("RBT");
  await db.logEntry.updateMany({
    where: {
      id: entryId,
      clientId,
      deletedAt: null,
      client: { archivedAt: null, rbtAssignments: { some: { rbtId: user.id } } },
    },
    data: { deletedAt: new Date() },
  });
  refresh();
}

function checkTime(value: string): { date: Date } | { error: string } {
  const date = fromTimeInput(value);
  if (!date) return { error: "Enter a valid time." };
  if (date.getTime() > Date.now() + FUTURE_LEEWAY_MS) return { error: "That time hasn't happened yet." };
  return { date };
}

function cleanNote(value: string) {
  const note = String(value ?? "").trim().slice(0, NOTE_MAX_LENGTH);
  return note || null;
}

function isToiletResult(value: string): value is ToiletResult {
  return Object.values(ToiletResult).includes(value as ToiletResult);
}

function isMealType(value: string): value is MealType {
  return Object.values(MealType).includes(value as MealType);
}

function isAmountEaten(value: string): value is AmountEaten {
  return Object.values(AmountEaten).includes(value as AmountEaten);
}
