"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const EVERY_MS = 60_000;
// Coming back to the tab fires both "visible" and "focus"; only refresh once
const MIN_GAP_MS = 5_000;

// Re-fetches the page's data every minute and when the person comes back to the tab,
// so entries from other RBTs show up. Never put this on a form: nothing typed is lost, but it's wasted work
export function AutoRefresh() {
  const router = useRouter();

  useEffect(() => {
    let last = Date.now();
    function refresh() {
      if (document.visibilityState !== "visible" || Date.now() - last < MIN_GAP_MS) return;
      last = Date.now();
      router.refresh();
    }

    const timer = setInterval(refresh, EVERY_MS);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [router]);

  return null;
}
