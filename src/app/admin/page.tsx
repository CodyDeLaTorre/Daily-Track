import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guards";
import { UserBar } from "@/components/user-bar";

export default function AdminHomePage() {
  return (
    <main className="mx-auto w-full max-w-3xl p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <AdminHome />
      </Suspense>
    </main>
  );
}

async function AdminHome() {
  const user = await requireRole("ADMIN");

  return (
    <>
      <UserBar name={user.name} />
      <h1 className="mt-6 text-2xl font-bold">Admin</h1>
      <nav className="mt-4 flex flex-col gap-3">
        <Link href="/admin/users" className="rounded-xl bg-white p-4 font-medium shadow-sm transition-shadow hover:shadow-md">
          Users
          <span className="block text-sm font-normal text-gray-600">
            Add, invite, and manage accounts
          </span>
        </Link>
        <Link href="/admin/clients" className="rounded-xl bg-white p-4 font-medium shadow-sm transition-shadow hover:shadow-md">
          Clients
          <span className="block text-sm font-normal text-gray-600">
            Add, archive, and assign RBTs and parents
          </span>
        </Link>
      </nav>
    </>
  );
}
