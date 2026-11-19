"use client";

import { useActionState } from "react";
import { createClient } from "../actions";

export function NewClientForm() {
  const [state, formAction, pending] = useActionState(createClient, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 font-medium">
        First name
        <input
          name="firstName"
          autoComplete="off"
          required
          defaultValue={state?.values.firstName}
          className="rounded-lg border px-3 py-2 font-normal"
        />
      </label>

      <label className="flex flex-col gap-1 font-medium">
        Last name
        <input
          name="lastName"
          autoComplete="off"
          required
          defaultValue={state?.values.lastName}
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
        {pending ? "Adding…" : "Add client"}
      </button>
    </form>
  );
}
