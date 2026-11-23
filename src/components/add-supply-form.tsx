"use client";

import { useState, useTransition } from "react";
import { SUPPLY_NAME_MAX, type SupplyResult } from "@/lib/supplies";

// Text box + Add button; `add` is a server action already bound to the child
export function AddSupplyForm({ add }: { add: (name: string) => Promise<SupplyResult> }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const result = await add(name);
        if ("error" in result) setError(result.error);
        else setName("");
      } catch {
        setError("Couldn't save. Check the connection and try again.");
      }
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={SUPPLY_NAME_MAX}
          placeholder="Add an item"
          aria-label="New item"
          className="min-w-0 flex-1 rounded-lg border border-[#6b7a7a] bg-white px-3 py-2"
        />
        <button
          type="submit"
          disabled={pending || name.trim() === ""}
          className="rounded-lg bg-primary px-4 py-2 font-semibold text-white transition-colors enabled:hover:bg-primary-dark disabled:opacity-60"
        >
          {pending ? "Adding…" : "Add"}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}
