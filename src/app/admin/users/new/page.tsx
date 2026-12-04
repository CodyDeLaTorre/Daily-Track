import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guards";
import { UserBar } from "@/components/user-bar";
import { NewUserForm } from "./new-user-form";

export default function NewUserPage() {
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <NewUser />
      </Suspense>
    </main>
  );
}

async function NewUser() {
  const admin = await requireRole("ADMIN");

  return (
    <>
      <UserBar name={admin.name} />
      <Link href="/admin/users" className="mt-6 inline-block underline">
        ← Users
      </Link>
      <h1 className="mt-2 text-2xl font-bold">Add user</h1>
      <p className="text-gray-600">They&apos;ll get an email with a link to set their password.</p>
      <div className="mt-4 max-w-md rounded-xl bg-white p-6 shadow-sm">
        <NewUserForm />
      </div>
    </>
  );
}
