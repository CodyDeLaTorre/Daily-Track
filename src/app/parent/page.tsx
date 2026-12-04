import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth/guards";
import { listParentChildren } from "@/lib/parent-access";
import { ClientAvatar } from "@/components/client-avatar";
import { SupplyBadge } from "@/components/supply-badge";
import { UserBar } from "@/components/user-bar";

export default function ParentHomePage() {
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <ParentHome />
      </Suspense>
    </main>
  );
}

async function ParentHome() {
  const user = await requireRole("PARENT");
  const children = await listParentChildren(user.id);
  // Most families have one child here; skip the extra tap
  if (children.length === 1) redirect(`/parent/children/${children[0].id}`);

  return (
    <>
      <UserBar name={user.name} />
      <h1 className="mt-6 text-3xl font-bold">My children</h1>

      {children.length === 0 ? (
        <p className="mt-6 max-w-md text-gray-600">
          No children are linked to your account yet. Contact the center.
        </p>
      ) : (
        <ul className="mt-6 flex max-w-md flex-col gap-3">
          {children.map((child) => (
            <li key={child.id}>
              <Link
                href={`/parent/children/${child.id}`}
                className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
              >
                <ClientAvatar {...child} />
                <span className="flex min-w-0 grow flex-col gap-1">
                  <span className="font-heading text-lg font-semibold">
                    {child.firstName} {child.lastName}
                  </span>
                  {child.supplies.length > 0 && (
                    <span className="flex flex-wrap gap-1.5 text-sm font-medium">
                      {child.supplies.map((supply) => (
                        <SupplyBadge key={supply.name} {...supply} />
                      ))}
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
          ))}
        </ul>
      )}
    </>
  );
}
