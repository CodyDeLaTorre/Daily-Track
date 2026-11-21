"use client";

import { useState } from "react";
import { editNap, endNap, startNap } from "../actions";
import { FormActions, NoteField, TimeField, useSaveEntry } from "../log-form-parts";

type NapFormProps = { clientId: string; defaultTime: string } & (
  | { mode: "start" }
  | { mode: "end"; entryId: string }
  // endTime is null for a nap still in progress; an ended nap can't be reopened
  | { mode: "edit"; entryId: string; endTime: string | null; note: string }
);

// "start" begins a new nap, "end" closes the one in progress, "edit" changes a saved nap
export function NapForm(props: NapFormProps) {
  const { clientId, defaultTime } = props;
  const initialEnd = props.mode === "edit" ? (props.endTime ?? "") : "";
  const initialNote = props.mode === "edit" ? props.note : "";
  const [time, setTime] = useState(defaultTime);
  const [end, setEnd] = useState(initialEnd);
  const [note, setNote] = useState(initialNote);
  const { save, pending, error } = useSaveEntry(clientId, props.mode === "edit");

  const changed = time !== defaultTime || end !== initialEnd || note !== initialNote;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (props.mode === "start") save(() => startNap(clientId, { time, note }));
    else if (props.mode === "end") save(() => endNap(clientId, { entryId: props.entryId, time }));
    else save(() => editNap(clientId, props.entryId, { start: time, end, note }));
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <TimeField value={time} onChange={setTime} label={props.mode === "edit" ? "Start" : "Time"} />

      {props.mode === "edit" && props.endTime !== null && <TimeField value={end} onChange={setEnd} label="End" />}

      {props.mode !== "end" && <NoteField value={note} onChange={setNote} />}

      <FormActions
        clientId={clientId}
        dirty={props.mode === "edit" ? changed : note.trim() !== ""}
        canSave={time !== "" && (props.mode !== "edit" || changed)}
        pending={pending}
        error={error}
        editing={props.mode === "edit"}
        saveLabel={{ start: "Start nap", end: "End nap", edit: "Save changes" }[props.mode]}
      />
    </form>
  );
}
