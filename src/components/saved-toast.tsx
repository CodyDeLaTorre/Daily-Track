"use client";

import { useEffect, useState, useTransition } from "react";

const VISIBLE_MS = 6_000;

// "Toilet · BM saved for Sam · Undo" bar shown after a save, then fades away
// No undo is passed when the change can't simply be taken back (e.g. ending a nap)
export function SavedToast({ message, undo }: { message: string; undo?: () => Promise<void> }) {
  const [visible, setVisible] = useState(true);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    // Drop ?saved= so a refresh or Back doesn't show the toast again
    window.history.replaceState(null, "", window.location.pathname);
    const timer = setTimeout(() => setVisible(false), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-4 mx-auto flex max-w-md items-center gap-3 rounded-xl bg-neutral-900 px-4 py-3 text-white shadow-lg"
    >
      <span className="grow">{message}</span>
      {undo && (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await undo();
              setVisible(false);
            })
          }
          className="rounded-lg px-3 py-1 font-semibold text-accent transition-colors enabled:hover:bg-white/10 disabled:opacity-60"
        >
          {pending ? "Undoing…" : "Undo"}
        </button>
      )}
    </div>
  );
}
