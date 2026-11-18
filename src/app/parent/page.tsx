import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guards";
import { UserBar } from "@/components/user-bar";

export default function ParentHomePage() {
  return (
    <main className="p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <ParentHome />
      </Suspense>
    </main>
  );
}

async function ParentHome() {
  const user = await requireRole("PARENT");

  return (
    <>
      <UserBar name={user.name} />
      <h1 className="mt-6 text-2xl font-bold">Daily Summary</h1>
      <p className="text-gray-600">Your child&apos;s day will show here.</p>
    </>
  );
}
