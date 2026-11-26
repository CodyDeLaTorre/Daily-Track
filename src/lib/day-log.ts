import "server-only";
import type { AmountEaten, LogEntry, MealType } from "@/generated/prisma/client";
import { db } from "@/lib/db";

export type DayEntry = LogEntry & { author: { name: string } };

export type DaySummaryData = {
  toilet: { count: number; lastAt: Date | null };
  meals: { mealType: MealType | null; amountEaten: AmountEaten | null }[];
  napMinutes: number;
  napping: boolean;
};

// One day's entries, newest first. No access check: the page checks who may see this child first
export function loadDayEntries(clientId: string, range: { start: Date; end: Date }): Promise<DayEntry[]> {
  return db.logEntry.findMany({
    where: { clientId, deletedAt: null, occurredAt: { gte: range.start, lt: range.end } },
    include: { author: { select: { name: true } } },
    orderBy: { occurredAt: "desc" },
  });
}

// The numbers on the summary card; expects entries newest first, as loadDayEntries returns them
export function summarizeDay(entries: LogEntry[]): DaySummaryData {
  const toilets = entries.filter((entry) => entry.type === "TOILET");
  const naps = entries.filter((entry) => entry.type === "NAP");
  return {
    toilet: { count: toilets.length, lastAt: toilets[0]?.occurredAt ?? null },
    meals: entries
      .filter((entry) => entry.type === "MEAL")
      .reverse()
      .map(({ mealType, amountEaten }) => ({ mealType, amountEaten })),
    napMinutes: naps.reduce(
      (total, nap) =>
        nap.napEndedAt ? total + Math.round((nap.napEndedAt.getTime() - nap.occurredAt.getTime()) / 60_000) : total,
      0,
    ),
    napping: naps.some((nap) => !nap.napEndedAt),
  };
}
