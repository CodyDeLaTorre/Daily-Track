"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset } from "./actions";

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 font-medium">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="name@email.com"
          className="rounded-lg border px-3 py-2 font-normal"
        />
      </label>

      {state?.message && (
        <p role="status" className="text-gray-700">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-primary py-2 font-semibold text-white transition-colors enabled:hover:bg-primary-dark disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send reset link"}
      </button>

      <Link href="/login" className="text-center underline">
        Back to sign in
      </Link>
    </form>
  );
}
