import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/guards";
import { formatDay, formatTime, timeAgo, todayRange } from "@/lib/time";
import { ClientAvatar } from "@/components/client-avatar";
import { UserBar } from "@/components/user-bar";

export default function RbtHomePage() {
  return (
    <main className="p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <RbtHome />
      </Suspense>
    </main>
  );
}

async function RbtHome() {
  const user = await requireRole("RBT");
  const { start, end } = todayRange();

  const clients = await db.client.findMany({
    where: { archivedAt: null, rbtAssignments: { some: { rbtId: user.id } } },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      logEntries: {
        where: { deletedAt: null, occurredAt: { gte: start, lt: end } },
        select: { type: true, occurredAt: true, napEndedAt: true },
        orderBy: { occurredAt: "desc" },
      },
      supplies: {
        where: { status: { not: "OK" } },
        select: { name: true, status: true },
        orderBy: { name: "asc" },
      },
    },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
  });

  return (
    <>
      <UserBar name={user.name} />
      <h1 className="mt-6 text-3xl font-bold">Today</h1>
      <p className="text-gray-600">{formatDay(new Date())}</p>

      {clients.length === 0 ? (
        <p className="mt-6 text-gray-600">No clients assigned yet. Ask an admin to assign you.</p>
      ) : (
        <ul className="mt-6 flex max-w-md flex-col gap-3">
          {clients.map((client) => {
            // Entries are newest first, so find() gives the most recent
            const lastToilet = client.logEntries.find((entry) => entry.type === "TOILET");
            const napping = client.logEntries.find(
              (entry) => entry.type === "NAP" && !entry.napEndedAt,
            );
            const count = client.logEntries.length;

            return (
              <li key={client.id}>
                <Link
                  href={`/rbt/clients/${client.id}`}
                  className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
                >
                  <ClientAvatar {...client} />
                  <span className="flex min-w-0 grow flex-col gap-1">
                    <span className="font-heading text-lg font-semibold">
                      {client.firstName} {client.lastName}
                    </span>
                    <span className="text-sm text-gray-600">
                      {count === 0
                        ? "No entries yet"
                        : [
                            lastToilet && `Last toilet ${timeAgo(lastToilet.occurredAt)}`,
                            `${count} ${count === 1 ? "entry" : "entries"}`,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                    </span>
                    {(napping || client.supplies.length > 0) && (
                      <span className="flex flex-wrap gap-1.5 text-sm font-medium">
                        {napping && (
                          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-primary-dark">
                            Napping since {formatTime(napping.occurredAt)}
                          </span>
                        )}
                        {client.supplies.map((supply) =>
                          supply.status === "LOW" ? (
                            <span
                              key={supply.name}
                              className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-800"
                            >
                              {supply.name} low
                            </span>
                          ) : (
                            <span
                              key={supply.name}
                              className="rounded-full bg-red-100 px-2.5 py-0.5 text-red-800"
                            >
                              {supply.name} out
                            </span>
                          ),
                        )}
                      </span>
                    )}
                  </span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-5 shrink-0 fill-none stroke-gray-600 stroke-2"
                  >
                    <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-4 max-w-md text-center text-sm text-gray-600">
        Only your assigned clients are shown.
      </p>
    </>
  );
}
