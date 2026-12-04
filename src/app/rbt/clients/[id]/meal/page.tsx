import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guards";
import { findAssignedClient } from "@/lib/rbt-access";
import { suggestedMealType, toTimeInput } from "@/lib/time";
import { ClientAvatar } from "@/components/client-avatar";
import { MealForm } from "./meal-form";

export default function LogMealPage({ params }: PageProps<"/rbt/clients/[id]/meal">) {
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <LogMeal params={params} />
      </Suspense>
    </main>
  );
}

async function LogMeal({ params }: Pick<PageProps<"/rbt/clients/[id]/meal">, "params">) {
  const user = await requireRole("RBT");
  const { id } = await params;
  const client = await findAssignedClient(user.id, id);
  if (!client) notFound();

  const now = new Date();

  return (
    <div className="flex max-w-md flex-col gap-5">
      <Link href={`/rbt/clients/${client.id}`} className="self-start underline">
        ← {client.firstName}
      </Link>

      <div className="flex items-center gap-3">
        <ClientAvatar {...client} size="sm" />
        <h1 className="text-2xl font-bold">Meal · {client.firstName}</h1>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <MealForm clientId={client.id} defaultTime={toTimeInput(now)} defaultMealType={suggestedMealType(now)} />
      </div>
    </div>
  );
}
