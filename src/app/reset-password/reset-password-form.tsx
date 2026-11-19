"use client";

import Link from "next/link";
import { useActionState } from "react";
import { submitNewPassword } from "./actions";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(submitNewPassword, undefined);

  if (state && "done" in state) {
    return (
      <div role="status" className="flex flex-col gap-4 text-center">
        <p>Your password has been updated.</p>
        <Link
          href="/login"
          className="rounded-lg bg-primary py-2 font-semibold text-white transition-colors hover:bg-primary-dark"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />

      <label className="flex flex-col gap-1 font-medium">
        New password
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="rounded-lg border px-3 py-2 font-normal"
        />
      </label>

      <label className="flex flex-col gap-1 font-medium">
        Confirm password
        <input
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="rounded-lg border px-3 py-2 font-normal"
        />
      </label>

      {state && "error" in state && (
        <p role="alert" className="text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-primary py-2 font-semibold text-white transition-colors enabled:hover:bg-primary-dark disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save password"}
      </button>
    </form>
  );
}
