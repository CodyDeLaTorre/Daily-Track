import type { SupplyStatus } from "@/generated/prisma/client";
import { SUPPLY_STATUS_LABELS } from "@/lib/supplies";

const STYLES: Record<SupplyStatus, string> = {
  OK: "bg-gray-100 text-gray-700",
  LOW: "bg-amber-100 text-amber-800",
  OUT: "bg-red-100 text-red-800",
};

// "Wipes low" pill; without a name it shows just the status ("Low")
export function SupplyBadge({ name, status }: { name?: string; status: SupplyStatus }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 ${STYLES[status]}`}>
      {name ? `${name} ${SUPPLY_STATUS_LABELS[status].toLowerCase()}` : SUPPLY_STATUS_LABELS[status]}
    </span>
  );
}
