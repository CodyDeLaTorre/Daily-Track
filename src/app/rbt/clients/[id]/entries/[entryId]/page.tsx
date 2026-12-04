import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { LogEntry } from "@/generated/prisma/client";
import { requireRole } from "@/lib/auth/guards";
import { findAssignedClient, findEditableEntry } from "@/lib/rbt-access";
import { toTimeInput } from "@/lib/time";
import { ClientAvatar } from "@/components/client-avatar";
import { ConfirmButton } from "@/components/confirm-button";
import { deleteEntryAndReturn } from "../../actions";
import { MealForm } from "../../meal/meal-form";
import { NapForm } from "../../nap/nap-form";
import { NoteForm } from "../../note/note-form";
import { ToiletForm } from "../../toilet/toilet-form";

const TITLES: Record<LogEntry["type"], string> = {
  TOILET: "Edit toilet",
  MEAL: "Edit meal",
  NAP: "Edit nap",
  NOTE: "Edit note",
};

export default function EditEntryPage({ params }: PageProps<"/rbt/clients/[id]/entries/[entryId]">) {
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <EditEntry params={params} />
      </Suspense>
    </main>
  );
}

async function EditEntry({ params }: Pick<PageProps<"/rbt/clients/[id]/entries/[entryId]">, "params">) {
  const user = await requireRole("RBT");
  const { id, entryId } = await params;
  const [client, entry] = await Promise.all([
    findAssignedClient(user.id, id),
    findEditableEntry(user.id, id, entryId),
  ]);
  // Someone else's entry, an older day, or a child you're not assigned to
  if (!client || !entry) notFound();

  return (
    <div className="flex max-w-md flex-col gap-5">
      <Link href={`/rbt/clients/${client.id}`} className="self-start underline">
        ← {client.firstName}
      </Link>

      <div className="flex items-center gap-3">
        <ClientAvatar {...client} size="sm" />
        <h1 className="text-2xl font-bold">
          {TITLES[entry.type]} · {client.firstName}
        </h1>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <EntryForm clientId={client.id} entry={entry} />
      </div>

      <form action={deleteEntryAndReturn.bind(null, client.id, entry.id)}>
        <ConfirmButton
          message="Delete this entry?"
          className="w-full rounded-lg border border-[#6b7a7a] bg-white py-2 font-semibold transition-colors hover:border-red-700 hover:bg-red-700 hover:text-white"
        >
          Delete entry
        </ConfirmButton>
      </form>
    </div>
  );
}

function EntryForm({ clientId, entry }: { clientId: string; entry: LogEntry }) {
  const time = toTimeInput(entry.occurredAt);
  const note = entry.note ?? "";

  switch (entry.type) {
    case "TOILET":
      return (
        <ToiletForm
          clientId={clientId}
          defaultTime={time}
          entry={{ id: entry.id, result: entry.toiletResult ?? "VOID", prompted: entry.toiletPrompted !== false, note }}
        />
      );
    case "MEAL":
      return (
        <MealForm
          clientId={clientId}
          defaultTime={time}
          defaultMealType={entry.mealType ?? "SNACK"}
          entry={{ id: entry.id, amount: entry.amountEaten ?? "SOME", note }}
        />
      );
    case "NAP":
      return (
        <NapForm
          mode="edit"
          clientId={clientId}
          defaultTime={time}
          entryId={entry.id}
          endTime={entry.napEndedAt ? toTimeInput(entry.napEndedAt) : null}
          note={note}
        />
      );
    case "NOTE":
      return <NoteForm clientId={clientId} defaultTime={time} entry={{ id: entry.id, note }} />;
  }
}
