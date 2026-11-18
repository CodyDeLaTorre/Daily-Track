import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser, homePathFor } from "@/lib/auth/guards";

export default function Home() {
  return (
    <Suspense fallback={null}>
      <RedirectHome />
    </Suspense>
  );
}

async function RedirectHome() {
  const user = await requireUser();
  return redirect(homePathFor(user.role));
}
