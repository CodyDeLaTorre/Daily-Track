"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { keepAlive, logout } from "@/lib/auth/actions";
import { IDLE_TIMEOUT_MS } from "@/lib/auth/config";

const PING_EVERY_MS = 60 * 1000; // tell the server at most once a minute
const LOGOUT_AFTER_MS = IDLE_TIMEOUT_MS - PING_EVERY_MS; // 14 minutes
const WARN_AFTER_MS = LOGOUT_AFTER_MS - 60 * 1000; // 13 minutes
const STORAGE_KEY = "dt_last_activity";

function readLastActivity() {
  return Number(localStorage.getItem(STORAGE_KEY)) || Date.now();
}

export function IdleTimeout() {
  const router = useRouter();
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    let lastPing = Date.now();
    let loggingOut = false;
    localStorage.setItem(STORAGE_KEY, String(Date.now()));

    async function onActivity() {
      const now = Date.now();
      localStorage.setItem(STORAGE_KEY, String(now));
      if (now - lastPing < PING_EVERY_MS) return;
      lastPing = now;
      if (!(await keepAlive())) router.push("/login");
    }

    function tick() {
      const idleFor = Date.now() - readLastActivity();
      if (idleFor >= LOGOUT_AFTER_MS) {
        if (!loggingOut) {
          loggingOut = true;
          logout();
        }
      } else if (idleFor >= WARN_AFTER_MS) {
        setSecondsLeft(Math.ceil((LOGOUT_AFTER_MS - idleFor) / 1000));
      } else {
        setSecondsLeft(null);
      }
    }

    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    const timer = setInterval(tick, 1000);

    return () => {
      events.forEach((e) => window.removeEventListener(e, onActivity));
      clearInterval(timer);
    };
  }, [router]);

  if (secondsLeft === null) return null;

  return (
    <div
      role="alertdialog"
      aria-live="assertive"
      className="fixed inset-x-4 bottom-4 flex items-center justify-between gap-4 rounded-lg border bg-white p-4 shadow-lg"
    >
      <p>You&apos;ll be logged out in {secondsLeft}s due to inactivity.</p>
      <button
        type="button"
        onClick={() => setSecondsLeft(null)}
        className="shrink-0 rounded-lg bg-primary px-3 py-2 font-semibold text-white transition-colors hover:bg-primary-dark"
      >
        Stay signed in
      </button>
    </div>
  );
}
