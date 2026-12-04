import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guards";
import { UserBar } from "@/components/user-bar";
import { NewClientForm } from "./new-client-form";

export default function NewClientPage() {
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <NewClient />
      </Suspense>
    </main>
  );
}

async function NewClient() {
  const admin = await requireRole("ADMIN");

  return (
    <>
      <UserBar name={admin.name} />
      <Link href="/admin/clients" className="mt-6 inline-block underline">
        ← Clients
      </Link>
      <h1 className="mt-2 text-2xl font-bold">Add client</h1>
      <div className="mt-4 max-w-md rounded-xl bg-white p-6 shadow-sm">
        <NewClientForm />
      </div>
    </>
  );
}
