import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { LogEntry } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/guards";
import { describeEntry } from "@/lib/log-labels";
import { findAssignedClient } from "@/lib/rbt-access";
import { formatDay, formatTime, todayRange } from "@/lib/time";
import { ClientAvatar } from "@/components/client-avatar";
import { SavedToast } from "@/components/saved-toast";
import { UserBar } from "@/components/user-bar";
import { deleteEntry } from "./actions";

export default function RbtClientPage({ params, searchParams }: PageProps<"/rbt/clients/[id]">) {
  return (
    <main className="p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <RbtClient params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function RbtClient({
  params,
  searchParams,
}: Pick<PageProps<"/rbt/clients/[id]">, "params" | "searchParams">) {
  const user = await requireRole("RBT");
  const { id } = await params;
  const { saved, edited } = await searchParams;
  const client = await findAssignedClient(user.id, id);
  if (!client) notFound();

  const { start, end } = todayRange();
  const [entries, flaggedSupplies] = await Promise.all([
    db.logEntry.findMany({
      where: { clientId: client.id, deletedAt: null, occurredAt: { gte: start, lt: end } },
      include: { author: { select: { name: true } } },
      orderBy: { occurredAt: "desc" },
    }),
    db.supply.findMany({
      where: { clientId: client.id, status: { not: "OK" } },
      select: { name: true, status: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const basePath = `/rbt/clients/${client.id}`;
  // Only trust ?saved= if that entry is really in today's list
  const savedEntry = entries.find((entry) => entry.id === saved);
  const openNap = entries.find((entry) => entry.type === "NAP" && !entry.napEndedAt);
  const now = new Date();
  const napMinutes = openNap ? Math.max(0, Math.round((now.getTime() - openNap.occurredAt.getTime()) / 60_000)) : 0;

  return (
    <>
      <UserBar name={user.name} />
      <div className="mt-4 flex max-w-md flex-col gap-5">
        <Link href="/rbt" className="self-start underline">
          ← Today
        </Link>

        <div className="flex items-center gap-3">
          <ClientAvatar {...client} />
          <div>
            <h1 className="text-3xl font-bold">
              {client.firstName} {client.lastName}
            </h1>
            <p className="text-gray-600">
              {formatDay(now)} · {entries.length}{" "}
              {entries.length === 1 ? "entry" : "entries"}
            </p>
          </div>
        </div>

        <nav aria-label="Log an entry" className="grid grid-cols-2 gap-3">
          <QuickLog href={`${basePath}/toilet`} label="Toilet" icon="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />
          <QuickLog href={`${basePath}/meal`} label="Meal" icon="M7 3v18M5 3v5a2 2 0 0 0 4 0V3M17 21V3c-1.7 0-3 2-3 5s1.3 4 3 4" />
          <QuickLog
            href={`${basePath}/nap`}
            label={openNap ? "End nap" : "Nap"}
            sublabel={openNap ? `${napMinutes} min` : undefined}
            icon="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"
          />
          <QuickLog href={`${basePath}/note`} label="Note" icon="M4 20h4L19 9l-4-4L4 16v4z" />
        </nav>

        <Link
          href={`${basePath}/supplies`}
          className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
        >
          <span className="flex grow flex-col gap-1.5">
            <span className="font-heading font-semibold">Supplies</span>
            {flaggedSupplies.length === 0 ? (
              <span className="text-sm text-gray-600">All supplies OK</span>
            ) : (
              <span className="flex flex-wrap gap-1.5 text-sm font-medium">
                {flaggedSupplies.map((supply) =>
                  supply.status === "LOW" ? (
                    <span key={supply.name} className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-800">
                      {supply.name} low
                    </span>
                  ) : (
                    <span key={supply.name} className="rounded-full bg-red-100 px-2.5 py-0.5 text-red-800">
                      {supply.name} out
                    </span>
                  ),
                )}
              </span>
            )}
          </span>
          <Chevron />
        </Link>

        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold">Timeline</h2>
          {entries.length === 0 ? (
            <p className="mt-2 text-gray-600">Nothing logged yet today.</p>
          ) : (
            <ul className="mt-2 divide-y">
              {entries.map((entry) => {
                const { title, detail } = describeEntry(entry);
                // Only your own entries can be edited (all of these are from today)
                const mine = entry.authorId === user.id;
                const row = (
                  <>
                    <span className="w-18 shrink-0 text-sm text-gray-600">
                      {formatTime(entry.occurredAt)}
                    </span>
                    <span className="flex min-w-0 grow flex-col">
                      <span className="font-medium">
                        {title}
                        {entry.editedAt && (
                          <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-normal text-gray-600">
                            edited
                          </span>
                        )}
                      </span>
                      {detail && <span className="text-sm text-gray-600">{detail}</span>}
                      {!mine && <span className="text-sm text-gray-600">by {firstName(entry.author.name)}</span>}
                    </span>
                  </>
                );
                return (
                  <li
                    key={entry.id}
                    className={entry.id === savedEntry?.id ? "-mx-2 rounded-lg bg-teal-50 px-2" : ""}
                  >
                    {mine ? (
                      <Link
                        href={`${basePath}/entries/${entry.id}`}
                        aria-label={`Edit ${title} at ${formatTime(entry.occurredAt)}`}
                        className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-gray-50"
                      >
                        {row}
                        <Chevron />
                      </Link>
                    ) : (
                      <div className="flex gap-3 py-2.5">{row}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {savedEntry && (
        <SavedToast
          key={savedEntry.id}
          message={edited ? "Changes saved" : savedMessage(savedEntry, client.firstName)}
          // Edits and ended naps can't be undone by deleting; tap the entry to fix them
          undo={
            edited || (savedEntry.type === "NAP" && savedEntry.napEndedAt)
              ? undefined
              : deleteEntry.bind(null, client.id, savedEntry.id)
          }
        />
      )}
    </>
  );
}

function savedMessage(entry: LogEntry, firstName: string) {
  if (entry.type === "NAP") return `Nap ${entry.napEndedAt ? "ended" : "started"} for ${firstName}`;
  return `${describeEntry(entry).title} saved for ${firstName}`;
}

function firstName(name: string) {
  return name.split(" ")[0];
}

function QuickLog({
  href,
  label,
  sublabel,
  icon,
}: {
  href: string;
  label: string;
  sublabel?: string;
  icon: string;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-22 flex-col items-center justify-center gap-1.5 rounded-2xl bg-primary font-heading text-lg font-semibold text-white transition-colors hover:bg-primary-dark"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 fill-none stroke-current stroke-2">
        <path d={icon} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
      {sublabel && <span className="font-sans text-sm font-normal">{sublabel}</span>}
    </Link>
  );
}

function Chevron() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0 fill-none stroke-gray-600 stroke-2">
      <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
