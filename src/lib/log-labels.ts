import type { AmountEaten, LogEntry, MealType, ToiletResult } from "@/generated/prisma/client";
import { formatTime } from "@/lib/time";

export const TOILET_RESULT_LABELS: Record<ToiletResult, string> = {
  VOID: "Void",
  BM: "BM",
  BOTH: "Both",
  DRY: "Dry",
  ACCIDENT: "Accident",
};

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  BREAKFAST: "Breakfast",
  LUNCH: "Lunch",
  SNACK: "Snack",
};

export const AMOUNT_LABELS: Record<AmountEaten, string> = {
  NONE: "Ate none",
  SOME: "Ate some",
  HALF: "Ate half",
  MOST: "Ate most",
  ALL: "Ate all",
};

type LogEntrySummary = Pick<
  LogEntry,
  "type" | "occurredAt" | "note" | "toiletResult" | "toiletPrompted" | "mealType" | "amountEaten" | "napEndedAt"
>;

// Turns a stored entry into the words shown on screen
export function describeEntry(entry: LogEntrySummary): { title: string; detail?: string } {
  switch (entry.type) {
    case "TOILET": {
      const result = entry.toiletResult ? TOILET_RESULT_LABELS[entry.toiletResult] : "Unknown";
      const initiated =
        entry.toiletPrompted === null ? undefined : entry.toiletPrompted ? "Prompted" : "Self-initiated";
      return { title: `Toilet · ${result}`, detail: joinDetail(initiated, entry.note) };
    }
    case "MEAL": {
      const meal = entry.mealType ? MEAL_TYPE_LABELS[entry.mealType] : "Meal";
      const amount = entry.amountEaten ? ` · ${AMOUNT_LABELS[entry.amountEaten]}` : "";
      return { title: `${meal}${amount}`, detail: entry.note ?? undefined };
    }
    case "NAP": {
      if (!entry.napEndedAt) return { title: "Nap", detail: "In progress" };
      const minutes = Math.round((entry.napEndedAt.getTime() - entry.occurredAt.getTime()) / 60_000);
      return {
        title: "Nap",
        detail: `${formatTime(entry.occurredAt)} – ${formatTime(entry.napEndedAt)} (${minutes} min)`,
      };
    }
    case "NOTE":
      return { title: "Note", detail: entry.note ?? undefined };
  }
}

function joinDetail(...parts: (string | null | undefined)[]) {
  return parts.filter(Boolean).join(" · ") || undefined;
}
