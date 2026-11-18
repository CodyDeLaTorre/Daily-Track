import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guards";
import { UserBar } from "@/components/user-bar";

export default function AdminHomePage() {
  return (
    <main className="p-6">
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
      <p className="text-gray-600">Client and user management will show here.</p>
    </>
  );
}
