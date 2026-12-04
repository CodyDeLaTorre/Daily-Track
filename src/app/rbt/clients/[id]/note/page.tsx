import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guards";
import { findAssignedClient } from "@/lib/rbt-access";
import { toTimeInput } from "@/lib/time";
import { ClientAvatar } from "@/components/client-avatar";
import { NoteForm } from "./note-form";

export default function LogNotePage({ params }: PageProps<"/rbt/clients/[id]/note">) {
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <LogNote params={params} />
      </Suspense>
    </main>
  );
}

async function LogNote({ params }: Pick<PageProps<"/rbt/clients/[id]/note">, "params">) {
  const user = await requireRole("RBT");
  const { id } = await params;
  const client = await findAssignedClient(user.id, id);
  if (!client) notFound();

  return (
    <div className="flex max-w-md flex-col gap-5">
      <Link href={`/rbt/clients/${client.id}`} className="self-start underline">
        ← {client.firstName}
      </Link>

      <div className="flex items-center gap-3">
        <ClientAvatar {...client} size="sm" />
        <h1 className="text-2xl font-bold">Note · {client.firstName}</h1>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <NoteForm clientId={client.id} defaultTime={toTimeInput(new Date())} />
      </div>
    </div>
  );
}
