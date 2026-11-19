import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { isResetTokenValid } from "@/lib/auth/password-reset";
import { ResetPasswordForm } from "./reset-password-form";

// The token is in this page's URL, so don't leak it to other sites via Referer
export const metadata: Metadata = { referrer: "no-referrer" };

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-4">
      <h1 className="text-center text-3xl font-bold">Choose a new password</h1>
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <Suspense fallback={<p>Loading…</p>}>
          <ResetPasswordContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function ResetPasswordContent({
  searchParams,
}: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  if (typeof token !== "string" || !(await isResetTokenValid(token))) {
    return (
      <p className="text-center">
        This link has expired or was already used.{" "}
        <Link href="/forgot-password" className="underline">
          Request a new one
        </Link>
        .
      </p>
    );
  }
  return <ResetPasswordForm token={token} />;
}
