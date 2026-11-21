"use client";

import { useState } from "react";
import { editNote, logNote } from "../actions";
import { FormActions, NoteField, TimeField, useSaveEntry } from "../log-form-parts";

// Without `entry` it logs a new note; with it, it edits that entry
export function NoteForm({
  clientId,
  defaultTime,
  entry,
}: {
  clientId: string;
  defaultTime: string;
  entry?: { id: string; note: string };
}) {
  const initial = { time: defaultTime, note: entry?.note ?? "" };
  const [time, setTime] = useState(initial.time);
  const [note, setNote] = useState(initial.note);
  const { save, pending, error } = useSaveEntry(clientId, !!entry);
  const hasNote = note.trim() !== "";
  const changed = time !== initial.time || note !== initial.note;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!hasNote) return;
    const input = { time, note };
    save(() => (entry ? editNote(clientId, entry.id, input) : logNote(clientId, input)));
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <TimeField value={time} onChange={setTime} />

      <NoteField value={note} onChange={setNote} required />

      <FormActions
        clientId={clientId}
        dirty={entry ? changed : hasNote}
        canSave={hasNote && (!entry || changed)}
        pending={pending}
        error={error}
        editing={!!entry}
        saveLabel={entry ? "Save changes" : "Save"}
      />
    </form>
  );
}
