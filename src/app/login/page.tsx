import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";
import { homePathFor } from "@/lib/auth/guards";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-4">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="text-center">
        <h1 className="text-3xl font-bold">DailyTrack</h1>
        <p className="text-gray-600">Sign in to your account</p>
      </div>
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <LoginForm />
      </div>
    </main>
  );
}

async function RedirectIfSignedIn() {
  const session = await getCurrentSession();
  if (session) redirect(homePathFor(session.user.role));
  return null;
}
