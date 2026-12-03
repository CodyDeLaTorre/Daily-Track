"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { SaveResult } from "./actions";

// Runs a log or edit action; success goes back to the day page with the "saved" toast
export function useSaveEntry(clientId: string, editing = false) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save(action: () => Promise<SaveResult>) {
    setError(null);
    startTransition(async () => {
      try {
        const saved = await action();
        if ("error" in saved) setError(saved.error);
        else router.push(`/rbt/clients/${clientId}?saved=${saved.entryId}${editing ? "&edited=1" : ""}`);
      } catch {
        // Network dropped or server down; the form keeps everything they picked
        setError("Couldn't save. Check the connection and tap Save again.");
      }
    });
  }

  return { save, pending, error };
}

export function TimeField({
  value,
  onChange,
  label = "Time",
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}) {
  return (
    <label className="flex flex-col gap-1 font-medium">
      {label}
      <input
        type="time"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="self-start rounded-lg border border-[#6b7a7a] px-3 py-2 font-normal"
      />
    </label>
  );
}

export function NoteField({
  value,
  onChange,
  required = false,
}: {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1 font-medium">
      {required ? "Note" : "Note (optional)"}
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        maxLength={500}
        rows={3}
        placeholder="Parents will see this. Don't name other children."
        className="rounded-lg border border-[#6b7a7a] px-3 py-2 font-normal"
      />
    </label>
  );
}

export function FormActions({
  clientId,
  dirty,
  canSave,
  pending,
  error,
  saveLabel = "Save",
  editing = false,
}: {
  clientId: string;
  dirty: boolean;
  canSave: boolean;
  pending: boolean;
  error: string | null;
  saveLabel?: string;
  editing?: boolean;
}) {
  return (
    <>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <Link
          href={`/rbt/clients/${clientId}`}
          onClick={(e) => {
            if (dirty && !window.confirm(editing ? "Discard your changes?" : "Discard this entry?")) e.preventDefault();
          }}
          className="flex-1 rounded-lg border border-[#6b7a7a] bg-white py-2 text-center font-semibold transition-colors hover:bg-gray-100"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={!canSave || pending}
          className="flex-1 rounded-lg bg-primary py-2 font-semibold text-white transition-colors enabled:hover:bg-primary-dark disabled:opacity-60"
        >
          {pending ? "Saving…" : saveLabel}
        </button>
      </div>
    </>
  );
}
