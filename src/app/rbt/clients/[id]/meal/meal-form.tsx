"use client";

import { useState } from "react";
import type { AmountEaten, MealType } from "@/generated/prisma/client";
import { AMOUNT_LABELS, MEAL_TYPE_LABELS } from "@/lib/log-labels";
import { ChoiceChips } from "@/components/choice-chips";
import { editMeal, logMeal } from "../actions";
import { FormActions, NoteField, TimeField, useSaveEntry } from "../log-form-parts";

const MEAL_OPTIONS = Object.entries(MEAL_TYPE_LABELS).map(([value, label]) => ({
  value: value as MealType,
  label,
}));

const AMOUNT_OPTIONS = Object.entries(AMOUNT_LABELS).map(([value, label]) => ({
  value: value as AmountEaten,
  label,
}));

// Without `entry` it logs a new meal; with it, it edits that entry
export function MealForm({
  clientId,
  defaultTime,
  defaultMealType,
  entry,
}: {
  clientId: string;
  defaultTime: string;
  defaultMealType: MealType;
  entry?: { id: string; amount: AmountEaten; note: string };
}) {
  const initial = { time: defaultTime, mealType: defaultMealType, amount: entry?.amount ?? null, note: entry?.note ?? "" };
  const [time, setTime] = useState(initial.time);
  const [mealType, setMealType] = useState<MealType>(initial.mealType);
  // No default: a wrong amount is the mistake that matters, so they must pick one
  const [amount, setAmount] = useState<AmountEaten | null>(initial.amount);
  const [note, setNote] = useState(initial.note);
  const { save, pending, error } = useSaveEntry(clientId, !!entry);

  const changed =
    time !== initial.time || mealType !== initial.mealType || amount !== initial.amount || note !== initial.note;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount) return;
    const input = { time, mealType, amount, note };
    save(() => (entry ? editMeal(clientId, entry.id, input) : logMeal(clientId, input)));
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <TimeField value={time} onChange={setTime} />

      <ChoiceChips legend="Meal" name="mealType" options={MEAL_OPTIONS} value={mealType} onChange={setMealType} />

      <ChoiceChips legend="Amount eaten" name="amount" options={AMOUNT_OPTIONS} value={amount} onChange={setAmount} />

      <NoteField value={note} onChange={setNote} />

      <FormActions
        clientId={clientId}
        dirty={entry ? changed : amount !== null || note.trim() !== ""}
        canSave={amount !== null && (!entry || changed)}
        pending={pending}
        error={error}
        editing={!!entry}
        saveLabel={entry ? "Save changes" : "Save"}
      />
    </form>
  );
}
