"use client";

import { useState } from "react";
import type { ToiletResult } from "@/generated/prisma/client";
import { TOILET_RESULT_LABELS } from "@/lib/log-labels";
import { ChoiceChips } from "@/components/choice-chips";
import { logToilet } from "../actions";
import { FormActions, NoteField, TimeField, useSaveEntry } from "../log-form-parts";

const RESULT_OPTIONS = Object.entries(TOILET_RESULT_LABELS).map(([value, label]) => ({
  value: value as ToiletResult,
  label,
}));

const INITIATED_OPTIONS = [
  { value: "prompted", label: "Prompted" },
  { value: "self", label: "Self-initiated" },
] as const;

export function ToiletForm({ clientId, defaultTime }: { clientId: string; defaultTime: string }) {
  const [time, setTime] = useState(defaultTime);
  const [result, setResult] = useState<ToiletResult | null>(null);
  const [initiated, setInitiated] = useState<"prompted" | "self">("prompted");
  const [note, setNote] = useState("");
  const { save, pending, error } = useSaveEntry(clientId);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!result) return;
    save(() => logToilet(clientId, { time, result, prompted: initiated === "prompted", note }));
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
        dirty={result !== null || note.trim() !== ""}
        canSave={result !== null}
        pending={pending}
        error={error}
      />
    </form>
  );
}
