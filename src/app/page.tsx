import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";
import { LogoutButton } from "@/components/logout-button";

export default function Home() {
  return (
    <main className="p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <SignedInAs />
      </Suspense>
    </main>
  );
}

async function SignedInAs() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");

  return (
    <div className="flex items-center gap-4">
      <p>
        Signed in as {session.user.name} ({session.user.role})
      </p>
      <LogoutButton />
    </div>
  );
}
