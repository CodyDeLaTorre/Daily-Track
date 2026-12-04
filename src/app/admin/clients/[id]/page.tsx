import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { SupplyStatus } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/guards";
import { AddSupplyForm } from "@/components/add-supply-form";
import { ConfirmButton } from "@/components/confirm-button";
import { SupplyBadge } from "@/components/supply-badge";
import { UserBar } from "@/components/user-bar";
import {
  addClientSupply,
  assignRbt,
  linkParent,
  removeClientSupply,
  unassignRbt,
  unlinkParent,
} from "../actions";

export default function AdminClientPage({ params }: PageProps<"/admin/clients/[id]">) {
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <AdminClient params={params} />
      </Suspense>
    </main>
  );
}

const userSelect = { select: { id: true, name: true, isActive: true } };

async function AdminClient({ params }: Pick<PageProps<"/admin/clients/[id]">, "params">) {
  const admin = await requireRole("ADMIN");
  const { id } = await params;

  const client = await db.client.findUnique({
    where: { id },
    include: {
      rbtAssignments: { include: { rbt: userSelect }, orderBy: { rbt: { name: "asc" } } },
      parents: { include: { parent: userSelect }, orderBy: { parent: { name: "asc" } } },
      supplies: { select: { id: true, name: true, status: true }, orderBy: { name: "asc" } },
    },
  });
  if (!client) notFound();

  const activeUsers = await db.user.findMany({
    where: { isActive: true, role: { in: ["RBT", "PARENT"] } },
    select: { id: true, name: true, role: true },
    orderBy: { name: "asc" },
  });

  const rbts = client.rbtAssignments.map((assignment) => assignment.rbt);
  const parents = client.parents.map((link) => link.parent);
  const isLinked = (list: { id: string }[], userId: string) =>
    list.some((user) => user.id === userId);

  return (
    <>
      <UserBar name={admin.name} />
      <Link href="/admin/clients" className="mt-6 inline-block underline">
        ← Clients
      </Link>
      <div className="mt-2 flex items-center gap-3">
        <h1 className="text-2xl font-bold">
          {client.firstName} {client.lastName}
        </h1>
        {client.archivedAt && (
          <span className="rounded-full bg-gray-200 px-2 py-0.5 text-sm">Archived</span>
        )}
      </div>

      <LinkedUsers
        title="RBTs"
        noun="RBT"
        linked={rbts}
        options={activeUsers.filter((u) => u.role === "RBT" && !isLinked(rbts, u.id))}
        addAction={assignRbt.bind(null, client.id)}
        removeAction={(userId) => unassignRbt.bind(null, client.id, userId)}
        addLabel="Assign"
      />

      <LinkedUsers
        title="Parents"
        noun="parent"
        linked={parents}
        options={activeUsers.filter((u) => u.role === "PARENT" && !isLinked(parents, u.id))}
        addAction={linkParent.bind(null, client.id)}
        removeAction={(userId) => unlinkParent.bind(null, client.id, userId)}
        addLabel="Link"
      />

      <Supplies clientId={client.id} supplies={client.supplies} />
    </>
  );
}

function Supplies({
  clientId,
  supplies,
}: {
  clientId: string;
  supplies: { id: string; name: string; status: SupplyStatus }[];
}) {
  return (
    <section className="mt-6 flex max-w-md flex-col gap-3 rounded-xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-semibold">Supplies</h2>

      {supplies.length === 0 ? (
        <p className="text-gray-600">No items yet.</p>
      ) : (
        <ul className="divide-y">
          {supplies.map((supply) => (
            <li key={supply.id} className="flex items-center justify-between gap-4 py-2">
              <span className="flex items-center gap-2">
                {supply.name}
                <span className="text-sm font-medium">
                  <SupplyBadge status={supply.status} />
                </span>
              </span>
              <form action={removeClientSupply.bind(null, clientId, supply.id)}>
                <ConfirmButton
                  message={`Remove ${supply.name} from the list?`}
                  className="rounded-lg border px-2 py-0.5 text-sm transition-colors hover:border-red-700 hover:bg-red-700 hover:text-white"
                >
                  Remove
                </ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
      )}

      <AddSupplyForm add={addClientSupply.bind(null, clientId)} />
    </section>
  );
}

type LinkedUser = { id: string; name: string; isActive: boolean };

function LinkedUsers({
  title,
  noun,
  linked,
  options,
  addAction,
  removeAction,
  addLabel,
}: {
  title: string;
  noun: string;
  linked: LinkedUser[];
  options: { id: string; name: string }[];
  addAction: (formData: FormData) => Promise<void>;
  removeAction: (userId: string) => () => Promise<void>;
  addLabel: string;
}) {
  return (
    <section className="mt-6 max-w-md rounded-xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-semibold">{title}</h2>

      {linked.length === 0 ? (
        <p className="mt-2 text-gray-600">No {noun}s yet.</p>
      ) : (
        <ul className="mt-2 divide-y">
          {linked.map((user) => (
            <li key={user.id} className="flex items-center justify-between gap-4 py-2">
              <span className="flex items-center gap-2">
                {user.name}
                {!user.isActive && (
                  <span className="rounded-full bg-gray-200 px-2 py-0.5 text-sm">Inactive</span>
                )}
              </span>
              <form action={removeAction(user.id)}>
                <button
                  type="submit"
                  className="rounded-lg border px-2 py-0.5 text-sm transition-colors hover:border-red-700 hover:bg-red-700 hover:text-white"
                >
                  Remove
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}

      {options.length === 0 ? (
        <p className="mt-3 text-sm text-gray-600">All active {noun}s are linked.</p>
      ) : (
        <form action={addAction} className="mt-3 flex gap-2">
          <select
            name="userId"
            required
            defaultValue=""
            aria-label={`Choose a ${noun}`}
            className="min-w-0 flex-1 rounded-lg border bg-white px-3 py-2"
          >
            <option value="" disabled>
              Choose a {noun}
            </option>
            {options.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg bg-primary px-3 py-2 font-semibold text-white transition-colors hover:bg-primary-dark"
          >
            {addLabel}
          </button>
        </form>
      )}
    </section>
  );
}
