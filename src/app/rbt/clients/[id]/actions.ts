"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { AmountEaten, MealType, ToiletResult } from "@/generated/prisma/client";
import type { LogEntry, LogType } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { recordAudit } from "@/lib/audit";
import { requireRole } from "@/lib/auth/guards";
import { findAssignedClient, findEditableEntry, findOpenNap } from "@/lib/rbt-access";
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

export type NoteInput = {
  time: string;
  note: string;
};

export type EndNapInput = {
  entryId: string;
  time: string;
};

export type EditNapInput = {
  start: string;
  end: string;
  note: string;
};

// The fields a form sets, after checking; used for both creating and editing
type EntryFields = {
  occurredAt: Date;
  note: string | null;
  toiletResult?: ToiletResult;
  toiletPrompted?: boolean;
  mealType?: MealType;
  amountEaten?: AmountEaten;
  napEndedAt?: Date;
};

type Checked = { data: EntryFields } | { error: string };

const NOTE_MAX_LENGTH = 500;
// Allows for a phone clock that runs a little ahead of the server's
const FUTURE_LEEWAY_MS = 5 * 60_000;
const BAD_INPUT: SaveResult = { error: "Something went wrong. Try again." };
const CANT_LOG: SaveResult = { error: "You can't log for this child." };
const CANT_EDIT: SaveResult = { error: "You can't edit this entry." };

export async function logToilet(clientId: string, input: ToiletInput): Promise<SaveResult> {
  return createEntry(clientId, "TOILET", input, toiletData);
}

export async function logMeal(clientId: string, input: MealInput): Promise<SaveResult> {
  return createEntry(clientId, "MEAL", input, mealData);
}

export async function logNote(clientId: string, input: NoteInput): Promise<SaveResult> {
  return createEntry(clientId, "NOTE", input, noteData);
}

export async function editToilet(clientId: string, entryId: string, input: ToiletInput): Promise<SaveResult> {
  return editEntry(clientId, entryId, "TOILET", input, toiletData);
}

export async function editMeal(clientId: string, entryId: string, input: MealInput): Promise<SaveResult> {
  return editEntry(clientId, entryId, "MEAL", input, mealData);
}

export async function editNote(clientId: string, entryId: string, input: NoteInput): Promise<SaveResult> {
  return editEntry(clientId, entryId, "NOTE", input, noteData);
}

export async function editNap(clientId: string, entryId: string, input: EditNapInput): Promise<SaveResult> {
  return editEntry(clientId, entryId, "NAP", input, napEditData);
}

export async function startNap(clientId: string, input: NoteInput): Promise<SaveResult> {
  const user = await requireRole("RBT");
  if (!isObject(input)) return BAD_INPUT;
  const client = await findAssignedClient(user.id, clientId);
  if (!client) return CANT_LOG;

  const occurredAt = checkTime(input.time);
  if ("error" in occurredAt) return occurredAt;
  if (await findOpenNap(clientId)) return { error: `${client.firstName} is already napping.` };

  const entry = await db.logEntry.create({
    data: {
      type: "NAP",
      clientId,
      authorId: user.id,
      occurredAt: occurredAt.date,
      note: cleanNote(input.note),
    },
    select: { id: true },
  });
  return { entryId: entry.id };
}

// Any RBT assigned to the child can end the nap, e.g. after a shift change
export async function endNap(clientId: string, input: EndNapInput): Promise<SaveResult> {
  const user = await requireRole("RBT");
  if (!isObject(input)) return BAD_INPUT;
  if (!(await findAssignedClient(user.id, clientId))) return CANT_LOG;

  const endedAt = checkTime(input.time);
  if ("error" in endedAt) return endedAt;

  const openNap = { id: String(input.entryId), clientId, type: "NAP", napEndedAt: null, deletedAt: null } as const;
  const nap = await db.logEntry.findFirst({ where: openNap, select: { occurredAt: true } });
  if (!nap) return { error: "This nap was already ended." };
  if (endedAt.date < nap.occurredAt) return { error: "The nap can't end before it started." };

  // "Still open" is part of the update, so two RBTs tapping End at once can't both end it
  const { count } = await db.logEntry.updateMany({ where: openNap, data: { napEndedAt: endedAt.date } });
  if (count === 0) return { error: "This nap was already ended." };
  return { entryId: openNap.id };
}

// Undo on the "saved" toast. Soft delete: the row stays for the record and every screen
// filters out deletedAt. Same rule as editing: your own entry, from today.
export async function deleteEntry(clientId: string, entryId: string) {
  await removeEntry(clientId, entryId);
  refresh();
}

// Delete button on the edit page; goes back to the day page since the entry is gone
export async function deleteEntryAndReturn(clientId: string, entryId: string) {
  await removeEntry(clientId, entryId);
  redirect(`/rbt/clients/${clientId}`);
}

async function removeEntry(clientId: string, entryId: string) {
  const user = await requireRole("RBT");
  const entry = await findEditableEntry(user.id, clientId, String(entryId));
  if (!entry) return;

  const { count } = await db.logEntry.updateMany({
    where: { id: entry.id, deletedAt: null },
    data: { deletedAt: new Date(), deletedById: user.id },
  });
  if (count > 0) await recordAudit(user.id, "entry.delete", entry.id, snapshot(entry));
}

async function createEntry<T>(
  clientId: string,
  type: LogType,
  input: T,
  check: (input: Record<string, unknown>) => Checked,
): Promise<SaveResult> {
  const user = await requireRole("RBT");
  if (!isObject(input)) return BAD_INPUT;
  if (!(await findAssignedClient(user.id, clientId))) return CANT_LOG;

  const checked = check(input);
  if ("error" in checked) return checked;

  const entry = await db.logEntry.create({
    data: { ...checked.data, type, clientId, authorId: user.id },
    select: { id: true },
  });
  return { entryId: entry.id };
}

async function editEntry<T>(
  clientId: string,
  entryId: string,
  type: LogType,
  input: T,
  check: (input: Record<string, unknown>, existing: LogEntry) => Checked,
): Promise<SaveResult> {
  const user = await requireRole("RBT");
  if (!isObject(input)) return BAD_INPUT;
  const existing = await findEditableEntry(user.id, clientId, String(entryId));
  if (!existing || existing.type !== type) return CANT_EDIT;

  const checked = check(input, existing);
  if ("error" in checked) return checked;

  const { count } = await db.logEntry.updateMany({
    where: { id: existing.id, deletedAt: null },
    data: { ...checked.data, editedAt: new Date() },
  });
  if (count === 0) return CANT_EDIT;
  // The old values, so the audit trail shows what the entry said before
  await recordAudit(user.id, "entry.edit", existing.id, snapshot(existing));
  return { entryId: existing.id };
}

function toiletData(input: Record<string, unknown>): Checked {
  if (!isToiletResult(input.result)) return { error: "Pick a result." };
  const time = checkTime(input.time);
  if ("error" in time) return time;
  return {
    data: {
      occurredAt: time.date,
      toiletResult: input.result,
      toiletPrompted: input.prompted === true,
      note: cleanNote(input.note),
    },
  };
}

function mealData(input: Record<string, unknown>): Checked {
  if (!isMealType(input.mealType)) return { error: "Pick a meal." };
  if (!isAmountEaten(input.amount)) return { error: "Pick how much was eaten." };
  const time = checkTime(input.time);
  if ("error" in time) return time;
  return {
    data: {
      occurredAt: time.date,
      mealType: input.mealType,
      amountEaten: input.amount,
      note: cleanNote(input.note),
    },
  };
}

function noteData(input: Record<string, unknown>): Checked {
  const note = cleanNote(input.note);
  if (!note) return { error: "Write a note." };
  const time = checkTime(input.time);
  if ("error" in time) return time;
  return { data: { occurredAt: time.date, note } };
}

// An ended nap keeps an end time (it can't be reopened); a nap in progress stays open
function napEditData(input: Record<string, unknown>, existing: LogEntry): Checked {
  const start = checkTime(input.start);
  if ("error" in start) return start;
  if (!existing.napEndedAt) return { data: { occurredAt: start.date, note: cleanNote(input.note) } };

  const end = checkTime(input.end);
  if ("error" in end) return end;
  if (end.date < start.date) return { error: "The nap can't end before it started." };
  return { data: { occurredAt: start.date, napEndedAt: end.date, note: cleanNote(input.note) } };
}

function snapshot(entry: LogEntry) {
  const { occurredAt, toiletResult, toiletPrompted, mealType, amountEaten, napEndedAt, note } = entry;
  return JSON.stringify({ occurredAt, toiletResult, toiletPrompted, mealType, amountEaten, napEndedAt, note });
}

function checkTime(value: unknown): { date: Date } | { error: string } {
  const date = fromTimeInput(String(value ?? ""));
  if (!date) return { error: "Enter a valid time." };
  if (date.getTime() > Date.now() + FUTURE_LEEWAY_MS) return { error: "That time hasn't happened yet." };
  return { date };
}

// Actions can be called directly with any JSON, not just from our forms
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function cleanNote(value: unknown) {
  const note = String(value ?? "").trim().slice(0, NOTE_MAX_LENGTH);
  return note || null;
}

function isToiletResult(value: unknown): value is ToiletResult {
  return Object.values(ToiletResult).includes(value as ToiletResult);
}

function isMealType(value: unknown): value is MealType {
  return Object.values(MealType).includes(value as MealType);
}

function isAmountEaten(value: unknown): value is AmountEaten {
  return Object.values(AmountEaten).includes(value as AmountEaten);
}
