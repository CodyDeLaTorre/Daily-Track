import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guards";
import { findAssignedClient, findOpenNap } from "@/lib/rbt-access";
import { formatTime, toTimeInput } from "@/lib/time";
import { ClientAvatar } from "@/components/client-avatar";
import { NapForm } from "./nap-form";

export default function LogNapPage({ params }: PageProps<"/rbt/clients/[id]/nap">) {
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <LogNap params={params} />
      </Suspense>
    </main>
  );
}

async function LogNap({ params }: Pick<PageProps<"/rbt/clients/[id]/nap">, "params">) {
  const user = await requireRole("RBT");
  const { id } = await params;
  const client = await findAssignedClient(user.id, id);
  if (!client) notFound();

  const openNap = await findOpenNap(client.id);
  const now = new Date();
  const minutes = openNap ? Math.max(0, Math.round((now.getTime() - openNap.occurredAt.getTime()) / 60_000)) : 0;

  return (
    <div className="flex max-w-md flex-col gap-5">
      <Link href={`/rbt/clients/${client.id}`} className="self-start underline">
        ← {client.firstName}
      </Link>

      <div className="flex items-center gap-3">
        <ClientAvatar {...client} size="sm" />
        <div>
          <h1 className="text-2xl font-bold">
            {openNap ? "End nap" : "Start nap"} · {client.firstName}
          </h1>
          {openNap && (
            <p className="text-gray-600">
              Napping since {formatTime(openNap.occurredAt)} · {minutes} min
            </p>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        {openNap ? (
          <NapForm mode="end" entryId={openNap.id} clientId={client.id} defaultTime={toTimeInput(now)} />
        ) : (
          <NapForm mode="start" clientId={client.id} defaultTime={toTimeInput(now)} />
        )}
      </div>
    </div>
  );
}
