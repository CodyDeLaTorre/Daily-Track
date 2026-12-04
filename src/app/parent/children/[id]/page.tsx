import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/guards";
import { loadDayEntries, summarizeDay } from "@/lib/day-log";
import { findParentChild } from "@/lib/parent-access";
import { dayRange, formatDay, shiftDay, toDayKey } from "@/lib/time";
import { AutoRefresh } from "@/components/auto-refresh";
import { ClientAvatar } from "@/components/client-avatar";
import { DayView } from "@/components/day-view";
import { UserBar } from "@/components/user-bar";

// Parents can look back this many days before today
const HISTORY_DAYS = 30;

export default function ParentChildPage({ params, searchParams }: PageProps<"/parent/children/[id]">) {
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <Suspense fallback={<p>Loading…</p>}>
        <ParentChild params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ParentChild({
  params,
  searchParams,
}: Pick<PageProps<"/parent/children/[id]">, "params" | "searchParams">) {
  const user = await requireRole("PARENT");
  const { id } = await params;
  const { date } = await searchParams;
  const child = await findParentChild(user.id, id);
  if (!child) notFound();

  const today = toDayKey(new Date());
  const oldest = shiftDay(today, -HISTORY_DAYS)!;
  const day = typeof date === "string" ? date : today;
  const range = dayRange(day);
  // "yyyy-MM-dd" sorts as text, so string compares work for the window
  if (!range || day < oldest || day > today) notFound();

  const isToday = day === today;
  const [entries, supplies, childCount] = await Promise.all([
    loadDayEntries(child.id, range),
    isToday
      ? db.supply.findMany({
          where: { clientId: child.id, status: { not: "OK" } },
          select: { name: true, status: true },
          orderBy: { name: "asc" },
        })
      : undefined,
    db.client.count({ where: { archivedAt: null, parents: { some: { parentId: user.id } } } }),
  ]);

  const basePath = `/parent/children/${child.id}`;
  const prev = shiftDay(day, -1)!;
  const next = shiftDay(day, 1)!;

  return (
    <>
      <UserBar name={user.name} />
      <AutoRefresh />
      <div className="mt-4 flex max-w-md flex-col gap-5">
        {/* With one child, /parent sends them straight back here, so there's nowhere to go */}
        {childCount > 1 && (
          <Link href="/parent" className="self-start underline">
            ← My children
          </Link>
        )}

        <div className="flex items-center gap-3">
          <ClientAvatar {...child} />
          <h1 className="text-3xl font-bold">
            {child.firstName} {child.lastName}
          </h1>
        </div>

        <DayView
          label={isToday ? `Today, ${formatDay(range.start)}` : formatDay(range.start)}
          prevHref={prev >= oldest ? `${basePath}?date=${prev}` : undefined}
          nextHref={isToday ? undefined : next === today ? basePath : `${basePath}?date=${next}`}
          entries={entries}
          summary={summarizeDay(entries)}
          supplies={supplies}
          emptyMessage={isToday ? "Nothing logged yet today." : undefined}
        />
      </div>
    </>
  );
}
