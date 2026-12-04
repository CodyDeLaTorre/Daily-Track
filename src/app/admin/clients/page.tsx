import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/guards";
import { ConfirmButton } from "@/components/confirm-button";
import { UserBar } from "@/components/user-bar";
import { setClientArchived } from "./actions";

export default function AdminClientsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <AdminClients />
      </Suspense>
    </main>
  );
}

async function AdminClients() {
  const admin = await requireRole("ADMIN");
  const clients = await db.client.findMany({
    select: {
      id: true,
      firstName: true,
      lastName: true,
      archivedAt: true,
      _count: { select: { rbtAssignments: true, parents: true } },
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });
  const active = clients.filter((client) => !client.archivedAt);
  const archived = clients.filter((client) => client.archivedAt);

  return (
    <>
      <UserBar name={admin.name} />
      <Link href="/admin" className="mt-6 inline-block underline">
        ← Admin
      </Link>
      <div className="mt-2 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Clients</h1>
        <Link
          href="/admin/clients/new"
          className="rounded-lg bg-primary px-3 py-2 font-semibold text-white transition-colors hover:bg-primary-dark"
        >
          Add client
        </Link>
      </div>

      <ClientList clients={active} emptyText="No active clients yet." />

      {archived.length > 0 && (
        <>
          <h2 className="mt-8 text-lg font-semibold">Archived</h2>
          <ClientList clients={archived} />
        </>
      )}
    </>
  );
}

type ClientRow = {
  id: string;
  firstName: string;
  lastName: string;
  archivedAt: Date | null;
  _count: { rbtAssignments: number; parents: number };
};

function ClientList({ clients, emptyText }: { clients: ClientRow[]; emptyText?: string }) {
  if (clients.length === 0) {
    return emptyText ? <p className="mt-4 text-gray-600">{emptyText}</p> : null;
  }

  return (
    <ul className="mt-4 divide-y rounded-xl bg-white shadow-sm">
      {clients.map((client) => {
        const name = `${client.firstName} ${client.lastName}`;
        const { rbtAssignments, parents } = client._count;

        return (
          <li
            key={client.id}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4"
          >
            <div className="min-w-0">
              <Link href={`/admin/clients/${client.id}`} className="font-medium underline">
                {name}
              </Link>
              <p className="text-sm text-gray-600">
                {plural(rbtAssignments, "RBT")} · {plural(parents, "parent")}
              </p>
            </div>
            <form action={setClientArchived.bind(null, client.id, !client.archivedAt)}>
              {client.archivedAt ? (
                <button
                  type="submit"
                  className="rounded-lg border px-2 py-0.5 text-sm transition-colors hover:bg-gray-100"
                >
                  Unarchive
                </button>
              ) : (
                <ConfirmButton
                  message={`Archive ${name}? RBTs and parents will no longer see them.`}
                  className="rounded-lg border px-2 py-0.5 text-sm transition-colors hover:border-red-700 hover:bg-red-700 hover:text-white"
                >
                  Archive
                </ConfirmButton>
              )}
            </form>
          </li>
        );
      })}
    </ul>
  );
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}
