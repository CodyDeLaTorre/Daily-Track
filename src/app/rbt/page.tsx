import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guards";
import { UserBar } from "@/components/user-bar";

export default function RbtHomePage() {
  return (
    <main className="p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <RbtHome />
      </Suspense>
    </main>
  );
}

async function RbtHome() {
  const user = await requireRole("RBT");

  return (
    <>
      <UserBar name={user.name} />
      <h1 className="mt-6 text-2xl font-bold">Today</h1>
      <p className="text-gray-600">Your assigned clients will show here.</p>
    </>
  );
}
