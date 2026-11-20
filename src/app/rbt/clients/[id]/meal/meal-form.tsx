"use client";

import { useState } from "react";
import type { AmountEaten, MealType } from "@/generated/prisma/client";
import { AMOUNT_LABELS, MEAL_TYPE_LABELS } from "@/lib/log-labels";
import { ChoiceChips } from "@/components/choice-chips";
import { logMeal } from "../actions";
import { FormActions, NoteField, TimeField, useSaveEntry } from "../log-form-parts";

const MEAL_OPTIONS = Object.entries(MEAL_TYPE_LABELS).map(([value, label]) => ({
  value: value as MealType,
  label,
}));

const AMOUNT_OPTIONS = Object.entries(AMOUNT_LABELS).map(([value, label]) => ({
  value: value as AmountEaten,
  label,
}));

export function MealForm({
  clientId,
  defaultTime,
  defaultMealType,
}: {
  clientId: string;
  defaultTime: string;
  defaultMealType: MealType;
}) {
  const [time, setTime] = useState(defaultTime);
  const [mealType, setMealType] = useState<MealType>(defaultMealType);
  // No default: a wrong amount is the mistake that matters, so they must pick one
  const [amount, setAmount] = useState<AmountEaten | null>(null);
  const [note, setNote] = useState("");
  const { save, pending, error } = useSaveEntry(clientId);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount) return;
    save(() => logMeal(clientId, { time, mealType, amount, note }));
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <TimeField value={time} onChange={setTime} />

      <ChoiceChips legend="Meal" name="mealType" options={MEAL_OPTIONS} value={mealType} onChange={setMealType} />

      <ChoiceChips legend="Amount eaten" name="amount" options={AMOUNT_OPTIONS} value={amount} onChange={setAmount} />

      <NoteField value={note} onChange={setNote} />

      <FormActions
        clientId={clientId}
        dirty={amount !== null || note.trim() !== ""}
        canSave={amount !== null}
        pending={pending}
        error={error}
      />
    </form>
  );
}
