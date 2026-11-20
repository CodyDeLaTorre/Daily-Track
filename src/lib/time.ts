import { TZDate } from "@date-fns/tz";
import { addDays, startOfDay } from "date-fns";

// "Today" and every displayed time use the center's clock, not the server's
export const CENTER_TIME_ZONE = process.env.CENTER_TIME_ZONE ?? "America/Phoenix";

export function todayRange(now = new Date()) {
  const start = startOfDay(new TZDate(now, CENTER_TIME_ZONE));
  return { start, end: addDays(start, 1) };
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
