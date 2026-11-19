"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 font-medium">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state?.email}
          placeholder="name@email.com"
          className="rounded-lg border px-3 py-2 font-normal"
        />
      </label>

      <label className="flex flex-col gap-1 font-medium">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="rounded-lg border px-3 py-2 font-normal"
        />
      </label>

      {state?.error && (
        <p role="alert" className="text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-primary py-2 font-semibold text-white transition-colors enabled:hover:bg-primary-dark disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign In"}
      </button>

      <Link href="/forgot-password" className="text-center underline">
        Forgot password?
      </Link>
    </form>
  );
}
