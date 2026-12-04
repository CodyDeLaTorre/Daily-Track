import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/guards";
import { findAssignedClient } from "@/lib/rbt-access";
import { ClientAvatar } from "@/components/client-avatar";
import { SupplyList } from "./supply-list";

export default function RbtSuppliesPage({ params }: PageProps<"/rbt/clients/[id]/supplies">) {
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <RbtSupplies params={params} />
      </Suspense>
    </main>
  );
}

async function RbtSupplies({ params }: Pick<PageProps<"/rbt/clients/[id]/supplies">, "params">) {
  const user = await requireRole("RBT");
  const { id } = await params;
  const client = await findAssignedClient(user.id, id);
  if (!client) notFound();

  const supplies = await db.supply.findMany({
    where: { clientId: client.id },
    select: { id: true, name: true, status: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="flex max-w-md flex-col gap-5">
      <Link href={`/rbt/clients/${client.id}`} className="self-start underline">
        ← {client.firstName}
      </Link>

      <div className="flex items-center gap-3">
        <ClientAvatar {...client} size="sm" />
        <h1 className="text-2xl font-bold">Supplies · {client.firstName}</h1>
      </div>

      <SupplyList clientId={client.id} supplies={supplies} />
    </div>
  );
}
