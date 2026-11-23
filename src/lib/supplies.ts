import type { SupplyStatus } from "@/generated/prisma/client";

// Every new client starts with these supplies (also used by prisma/seed.ts)
export const DEFAULT_SUPPLIES = ["Wipes", "Diapers", "Snacks", "Shirt", "Pants", "Socks", "Underwear"];

export const SUPPLY_NAME_MAX = 40;

export const SUPPLY_STATUS_LABELS: Record<SupplyStatus, string> = {
  OK: "OK",
  LOW: "Low",
  OUT: "Out",
};

export type SupplyResult = { ok: true } | { error: string };

// "  Extra   socks " → "Extra socks"; null if empty, too long, or not text
export function cleanSupplyName(value: unknown) {
  if (typeof value !== "string") return null;
  const name = value.trim().replace(/\s+/g, " ");
  return name.length > 0 && name.length <= SUPPLY_NAME_MAX ? name : null;
}

export function isSupplyStatus(value: unknown): value is SupplyStatus {
  return typeof value === "string" && value in SUPPLY_STATUS_LABELS;
}
