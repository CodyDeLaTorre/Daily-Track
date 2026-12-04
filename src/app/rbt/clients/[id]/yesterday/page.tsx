import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guards";
import { loadDayEntries, summarizeDay } from "@/lib/day-log";
import { findAssignedClient } from "@/lib/rbt-access";
import { dayRange, formatDay, shiftDay, toDayKey } from "@/lib/time";
import { AutoRefresh } from "@/components/auto-refresh";
import { ClientAvatar } from "@/components/client-avatar";
import { DayView } from "@/components/day-view";
import { UserBar } from "@/components/user-bar";

export default function RbtYesterdayPage({ params }: PageProps<"/rbt/clients/[id]/yesterday">) {
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <RbtYesterday params={params} />
      </Suspense>
    </main>
  );
}

// Read-only: RBTs can look back one day for handoff, but only change today's entries
async function RbtYesterday({ params }: Pick<PageProps<"/rbt/clients/[id]/yesterday">, "params">) {
  const user = await requireRole("RBT");
  const { id } = await params;
  const client = await findAssignedClient(user.id, id);
  if (!client) notFound();

  const range = dayRange(shiftDay(toDayKey(new Date()), -1)!)!;
  const entries = await loadDayEntries(client.id, range);
  const todayHref = `/rbt/clients/${client.id}`;

  return (
    <>
      <UserBar name={user.name} />
      <AutoRefresh />
      <div className="mt-4 flex max-w-md flex-col gap-5">
        <Link href={todayHref} className="self-start underline">
          ← {client.firstName} today
        </Link>

        <div className="flex items-center gap-3">
          <ClientAvatar {...client} size="sm" />
          <h1 className="text-2xl font-bold">
            {client.firstName} {client.lastName}
          </h1>
        </div>

        <DayView
          label={formatDay(range.start)}
          nextHref={todayHref}
          entries={entries}
          summary={summarizeDay(entries)}
        />
      </div>
    </>
  );
}
