"use client";

import { useState } from "react";
import { endNap, startNap } from "../actions";
import { FormActions, NoteField, TimeField, useSaveEntry } from "../log-form-parts";

// "start" begins a new nap; "end" closes the nap that's in progress
export function NapForm(
  props: { clientId: string; defaultTime: string } & ({ mode: "start" } | { mode: "end"; entryId: string }),
) {
  const { clientId, defaultTime } = props;
  const [time, setTime] = useState(defaultTime);
  const [note, setNote] = useState("");
  const { save, pending, error } = useSaveEntry(clientId);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (props.mode === "start") save(() => startNap(clientId, { time, note }));
    else save(() => endNap(clientId, { entryId: props.entryId, time }));
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <TimeField value={time} onChange={setTime} />

      {props.mode === "start" && <NoteField value={note} onChange={setNote} />}

      <FormActions
        clientId={clientId}
        dirty={note.trim() !== ""}
        canSave={time !== ""}
        pending={pending}
        error={error}
        saveLabel={props.mode === "start" ? "Start nap" : "End nap"}
      />
    </form>
  );
}
