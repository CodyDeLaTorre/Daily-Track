"use client";

import { useOptimistic, useState, useTransition } from "react";
import type { SupplyStatus } from "@/generated/prisma/client";
import { SUPPLY_STATUS_LABELS } from "@/lib/supplies";
import { AddSupplyForm } from "@/components/add-supply-form";
import { ChoiceChips } from "@/components/choice-chips";
import { ConfirmButton } from "@/components/confirm-button";
import { SavedToast } from "@/components/saved-toast";
import { addSupply, removeSupply, setSupplyStatus } from "./actions";

type Supply = { id: string; name: string; status: SupplyStatus };

const STATUS_OPTIONS = Object.entries(SUPPLY_STATUS_LABELS).map(([value, label]) => ({
  value: value as SupplyStatus,
  label,
}));

// A chip tap saves right away; the toast offers Undo back to the old status
export function SupplyList({ clientId, supplies }: { clientId: string; supplies: Supply[] }) {
  const [shown, showStatus] = useOptimistic(supplies, (list, change: { id: string; status: SupplyStatus }) =>
    list.map((supply) => (supply.id === change.id ? { ...supply, status: change.status } : supply)),
  );
  const [toast, setToast] = useState<{ key: number; message: string; undo: () => Promise<void> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function changeStatus(supply: Supply, status: SupplyStatus) {
    setError(null);
    startTransition(async () => {
      showStatus({ id: supply.id, status });
      try {
        const result = await setSupplyStatus(clientId, supply.id, status);
        if ("error" in result) {
          setError(result.error);
          return;
        }
        setToast({
          key: Date.now(),
          message: `${supply.name} marked ${SUPPLY_STATUS_LABELS[status].toLowerCase()}`,
          undo: async () => {
            await setSupplyStatus(clientId, supply.id, result.previous);
          },
        });
      } catch {
        setError("Couldn't save. Check the connection and try again.");
      }
    });
  }

  return (
    <>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        {shown.length === 0 ? (
          <p className="text-gray-600">No items yet.</p>
        ) : (
          <ul className="divide-y">
            {shown.map((supply) => (
              <li key={supply.id} className="flex flex-col gap-1 py-3 first:pt-0">
                <ChoiceChips
                  legend={supply.name}
                  name={`status-${supply.id}`}
                  options={STATUS_OPTIONS}
                  value={supply.status}
                  onChange={(status) => changeStatus(supply, status)}
                />
                <form action={removeSupply.bind(null, clientId, supply.id)} className="self-end">
                  <ConfirmButton
                    message={`Remove ${supply.name} from the list?`}
                    className="rounded-lg px-2 py-1 text-sm text-gray-600 underline transition-colors hover:text-red-700"
                  >
                    Remove
                  </ConfirmButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>

      <AddSupplyForm add={addSupply.bind(null, clientId)} />

      {toast && <SavedToast key={toast.key} message={toast.message} undo={toast.undo} />}
    </>
  );
}
