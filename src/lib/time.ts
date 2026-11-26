import { TZDate } from "@date-fns/tz";
import { addDays, format, startOfDay } from "date-fns";
import type { MealType } from "@/generated/prisma/client";

// "Today" and every displayed time use the center's clock, not the server's
export const CENTER_TIME_ZONE = process.env.CENTER_TIME_ZONE ?? "America/Phoenix";

export function todayRange(now = new Date()) {
  const start = startOfDay(new TZDate(now, CENTER_TIME_ZONE));
  return { start, end: addDays(start, 1) };
}

// Days travel in links as "2026-11-22" on the center's clock
export function toDayKey(date: Date) {
  return format(new TZDate(date, CENTER_TIME_ZONE), "yyyy-MM-dd");
}

// Midnight to midnight for a day key; null for junk like "2026-02-30" or "yesterday"
export function dayRange(key: string) {
  const start = parseDayKey(key);
  return start ? { start, end: addDays(start, 1) } : null;
}

// "2026-11-22" minus 1 → "2026-11-21"
export function shiftDay(key: string, days: number) {
  const start = parseDayKey(key);
  return start ? toDayKey(addDays(start, days)) : null;
}

function parseDayKey(key: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const start = new TZDate(year, month, day, CENTER_TIME_ZONE);
  // JS rolls Feb 30 over to Mar 2; reject it instead
  if (start.getFullYear() !== year || start.getMonth() !== month || start.getDate() !== day) return null;
  return start;
}

export function formatDay(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: CENTER_TIME_ZONE,
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(date); // "Thursday, November 19"
}

export function formatTime(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: CENTER_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(date); // "12:40 PM"
}

export function timeAgo(date: Date, now = new Date()) {
  const minutes = Math.round((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours} hr ${minutes % 60} min ago`;
}

// For <input type="time">, which wants "HH:mm" with no date or zone
export function toTimeInput(date: Date) {
  return format(new TZDate(date, CENTER_TIME_ZONE), "HH:mm"); // "14:05"
}

// "14:05" from a time input → today at 2:05 PM on the center's clock
export function fromTimeInput(value: string, now = new Date()): Date | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  const today = new TZDate(now, CENTER_TIME_ZONE);
  const time = new TZDate(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
    Number(match[1]),
    Number(match[2]),
    CENTER_TIME_ZONE,
  );
  return new Date(time.getTime());
}

// Pre-picks the meal on the form from the center's clock; the RBT can change it
export function suggestedMealType(now = new Date()): MealType {
  const local = new TZDate(now, CENTER_TIME_ZONE);
  const minutes = local.getHours() * 60 + local.getMinutes();
  if (minutes < 10 * 60 + 30) return "BREAKFAST"; // before 10:30 AM
  if (minutes < 13 * 60 + 30) return "LUNCH"; // before 1:30 PM
  return "SNACK";
}
