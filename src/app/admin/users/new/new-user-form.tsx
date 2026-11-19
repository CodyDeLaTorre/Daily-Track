"use client";

import { useActionState } from "react";
import { createUser } from "../actions";

export function NewUserForm() {
  const [state, formAction, pending] = useActionState(createUser, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 font-medium">
        Name
        <input
          name="name"
          autoComplete="off"
          required
          defaultValue={state?.values.name}
          className="rounded-lg border px-3 py-2 font-normal"
        />
      </label>

      <label className="flex flex-col gap-1 font-medium">
        Email
        <input
          name="email"
          type="email"
          autoComplete="off"
          required
          defaultValue={state?.values.email}
          placeholder="name@email.com"
          className="rounded-lg border px-3 py-2 font-normal"
        />
      </label>

      <label className="flex flex-col gap-1 font-medium">
        Role
        <select
          name="role"
          required
          defaultValue={state?.values.role ?? ""}
          className="rounded-lg border bg-white px-3 py-2 font-normal"
        >
          <option value="" disabled>
            Choose a role
          </option>
          <option value="RBT">RBT</option>
          <option value="PARENT">Parent</option>
          <option value="ADMIN">Admin</option>
        </select>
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
        {pending ? "Sending…" : "Send invite"}
      </button>
    </form>
  );
}
