import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/guards";
import { UserBar } from "@/components/user-bar";
import { setUserActive } from "./actions";

export default function AdminUsersPage() {
  return (
    <main className="mx-auto w-full max-w-3xl p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <AdminUsers />
      </Suspense>
    </main>
  );
}

const ROLE_LABELS = { RBT: "RBT", PARENT: "Parent", ADMIN: "Admin" } as const;

async function AdminUsers() {
  const admin = await requireRole("ADMIN");
  const users = await db.user.findMany({
    select: { id: true, name: true, email: true, role: true, isActive: true },
    orderBy: [{ role: "asc" }, { name: "asc" }],
  });

  return (
    <>
      <UserBar name={admin.name} />
      <Link href="/admin" className="mt-6 inline-block underline">
        ← Admin
      </Link>
      <div className="mt-2 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Users</h1>
        <Link
          href="/admin/users/new"
          className="rounded-lg bg-primary px-3 py-2 font-semibold text-white transition-colors hover:bg-primary-dark"
        >
          Add user
        </Link>
      </div>

      <ul className="mt-4 divide-y rounded-xl bg-white shadow-sm">
        {users.map((user) => (
          <li key={user.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4">
            <div className="min-w-0">
              <p className="font-medium">{user.name}</p>
              <p className="truncate text-sm text-gray-600">{user.email}</p>
            </div>
            <div className="flex items-center gap-2 text-sm">
              {!user.isActive && (
                <span className="rounded-full bg-gray-200 px-2 py-0.5">Inactive</span>
              )}
              <span className="rounded-full border px-2 py-0.5">{ROLE_LABELS[user.role]}</span>
              {user.id !== admin.id && (
                <form action={setUserActive.bind(null, user.id, !user.isActive)}>
                  <button
                    type="submit"
                    className={
                      user.isActive
                        ? "rounded-lg border px-2 py-0.5 transition-colors hover:border-red-700 hover:bg-red-700 hover:text-white"
                        : "rounded-lg border px-2 py-0.5 transition-colors hover:bg-gray-100"
                    }
                  >
                    {user.isActive ? "Deactivate" : "Reactivate"}
                  </button>
                </form>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
