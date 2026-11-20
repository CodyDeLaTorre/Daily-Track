"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ToiletResult } from "@/generated/prisma/client";
import { TOILET_RESULT_LABELS } from "@/lib/log-labels";
import { ChoiceChips } from "@/components/choice-chips";
import { logToilet } from "../actions";

const RESULT_OPTIONS = Object.entries(TOILET_RESULT_LABELS).map(([value, label]) => ({
  value: value as ToiletResult,
  label,
}));

const INITIATED_OPTIONS = [
  { value: "prompted", label: "Prompted" },
  { value: "self", label: "Self-initiated" },
] as const;

export function ToiletForm({ clientId, defaultTime }: { clientId: string; defaultTime: string }) {
  const router = useRouter();
  const [time, setTime] = useState(defaultTime);
  const [result, setResult] = useState<ToiletResult | null>(null);
  const [initiated, setInitiated] = useState<"prompted" | "self">("prompted");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const backPath = `/rbt/clients/${clientId}`;
  const dirty = result !== null || note.trim() !== "";

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!result) return;
    setError(null);
    startTransition(async () => {
      try {
        const saved = await logToilet(clientId, { time, result, prompted: initiated === "prompted", note });
        if ("error" in saved) setError(saved.error);
        else router.push(`${backPath}?saved=${saved.entryId}`);
      } catch {
        // Network dropped or server down; keep everything they picked
        setError("Couldn't save. Check the connection and tap Save again.");
      }
    });
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-5">
      <label className="flex flex-col gap-1 font-medium">
        Time
        <input
          type="time"
          required
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="self-start rounded-lg border border-[#6b7a7a] px-3 py-2 font-normal"
        />
      </label>

      <ChoiceChips legend="Result" name="result" options={RESULT_OPTIONS} value={result} onChange={setResult} />

      <ChoiceChips
        legend="Initiated by"
        name="initiated"
        options={[...INITIATED_OPTIONS]}
        value={initiated}
        onChange={setInitiated}
      />

      <label className="flex flex-col gap-1 font-medium">
        Note (optional)
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Don't name other children."
          className="rounded-lg border border-[#6b7a7a] px-3 py-2 font-normal"
        />
      </label>

      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <Link
          href={backPath}
          onClick={(e) => {
            if (dirty && !window.confirm("Discard this entry?")) e.preventDefault();
          }}
          className="flex-1 rounded-lg border border-[#6b7a7a] bg-white py-2 text-center font-semibold transition-colors hover:bg-gray-100"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={!result || pending}
          className="flex-1 rounded-lg bg-primary py-2 font-semibold text-white transition-colors enabled:hover:bg-primary-dark disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
