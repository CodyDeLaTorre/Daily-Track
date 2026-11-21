"use client";

import { useState } from "react";
import type { ToiletResult } from "@/generated/prisma/client";
import { TOILET_RESULT_LABELS } from "@/lib/log-labels";
import { ChoiceChips } from "@/components/choice-chips";
import { editToilet, logToilet } from "../actions";
import { FormActions, NoteField, TimeField, useSaveEntry } from "../log-form-parts";

const RESULT_OPTIONS = Object.entries(TOILET_RESULT_LABELS).map(([value, label]) => ({
  value: value as ToiletResult,
  label,
}));

const INITIATED_OPTIONS = [
  { value: "prompted", label: "Prompted" },
  { value: "self", label: "Self-initiated" },
] as const;

// Without `entry` it logs a new visit; with it, it edits that entry
export function ToiletForm({
  clientId,
  defaultTime,
  entry,
}: {
  clientId: string;
  defaultTime: string;
  entry?: { id: string; result: ToiletResult; prompted: boolean; note: string };
}) {
  const initial = {
    time: defaultTime,
    result: entry?.result ?? null,
    initiated: entry && !entry.prompted ? "self" : "prompted",
    note: entry?.note ?? "",
  } as const;
  const [time, setTime] = useState(initial.time);
  const [result, setResult] = useState<ToiletResult | null>(initial.result);
  const [initiated, setInitiated] = useState<"prompted" | "self">(initial.initiated);
  const [note, setNote] = useState(initial.note);
  const { save, pending, error } = useSaveEntry(clientId, !!entry);

  const changed =
    time !== initial.time || result !== initial.result || initiated !== initial.initiated || note !== initial.note;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!result) return;
    const input = { time, result, prompted: initiated === "prompted", note };
    save(() => (entry ? editToilet(clientId, entry.id, input) : logToilet(clientId, input)));
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <TimeField value={time} onChange={setTime} />

      <ChoiceChips legend="Result" name="result" options={RESULT_OPTIONS} value={result} onChange={setResult} />

      <ChoiceChips
        legend="Initiated by"
        name="initiated"
        options={[...INITIATED_OPTIONS]}
        value={initiated}
        onChange={setInitiated}
      />

      <NoteField value={note} onChange={setNote} />

      <FormActions
        clientId={clientId}
        dirty={entry ? changed : result !== null || note.trim() !== ""}
        canSave={result !== null && (!entry || changed)}
        pending={pending}
        error={error}
        editing={!!entry}
        saveLabel={entry ? "Save changes" : "Save"}
      />
    </form>
  );
}
