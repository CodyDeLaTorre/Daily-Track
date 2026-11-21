"use client";

import { useState } from "react";
import { logNote } from "../actions";
import { FormActions, NoteField, TimeField, useSaveEntry } from "../log-form-parts";

export function NoteForm({ clientId, defaultTime }: { clientId: string; defaultTime: string }) {
  const [time, setTime] = useState(defaultTime);
  const [note, setNote] = useState("");
  const { save, pending, error } = useSaveEntry(clientId);
  const hasNote = note.trim() !== "";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!hasNote) return;
    save(() => logNote(clientId, { time, note }));
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <TimeField value={time} onChange={setTime} />

      <NoteField value={note} onChange={setNote} required />

      <FormActions clientId={clientId} dirty={hasNote} canSave={hasNote} pending={pending} error={error} />
    </form>
  );
}
