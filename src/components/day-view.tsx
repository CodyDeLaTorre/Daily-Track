import Link from "next/link";
import type { SupplyStatus } from "@/generated/prisma/client";
import type { DayEntry, DaySummaryData } from "@/lib/day-log";
import { AMOUNT_LABELS, describeEntry, MEAL_TYPE_LABELS } from "@/lib/log-labels";
import { formatTime } from "@/lib/time";
import { SupplyBadge } from "@/components/supply-badge";

type FlaggedSupply = { name: string; status: SupplyStatus };

// Read-only day for parents, admins and RBT "yesterday": arrows, summary card, then the timeline
export function DayView({
  label,
  prevHref,
  nextHref,
  entries,
  summary,
  supplies,
  emptyMessage,
}: {
  label: string;
  prevHref?: string;
  nextHref?: string;
  entries: DayEntry[];
  summary: DaySummaryData;
  // Only pass for today: we keep current status, not what it was on past days
  supplies?: FlaggedSupply[];
  emptyMessage?: string;
}) {
  return (
    <div className="flex flex-col gap-5">
      <DayNav label={label} prevHref={prevHref} nextHref={nextHref} />

      {/* Today's card still matters before anything is logged: it carries the supplies to bring */}
      {(entries.length > 0 || supplies) && <DaySummary summary={summary} supplies={supplies} />}

      {entries.length === 0 ? (
        <p className="rounded-2xl bg-white p-4 text-gray-600 shadow-sm">
          {emptyMessage ?? `Nothing was logged on ${label}.`}
        </p>
      ) : (
        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold">Timeline</h2>
          <ul className="mt-2 divide-y">
            {entries.map((entry) => (
              <li key={entry.id} className="flex gap-3 py-2.5">
                <EntryRow entry={entry} showAuthor />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

// "← Saturday, November 22 →"; a missing href greys that arrow out
export function DayNav({ label, prevHref, nextHref }: { label: string; prevHref?: string; nextHref?: string }) {
  return (
    <nav aria-label="Choose a day" className="flex items-center justify-between gap-2">
      <DayArrow href={prevHref} label="Previous day" path="M15 6l-6 6 6 6" />
      <h2 className="text-center text-lg font-semibold">{label}</h2>
      <DayArrow href={nextHref} label="Next day" path="M9 6l6 6-6 6" />
    </nav>
  );
}

function DayArrow({ href, label, path }: { href?: string; label: string; path: string }) {
  const icon = (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 fill-none stroke-current stroke-2">
      <path d={path} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  const box = "flex size-11 shrink-0 items-center justify-center rounded-full";
  if (!href) {
    return (
      <span aria-hidden="true" className={`${box} text-gray-300`}>
        {icon}
      </span>
    );
  }
  return (
    <Link href={href} aria-label={label} className={`${box} bg-white shadow-sm transition-shadow hover:shadow-md`}>
      {icon}
    </Link>
  );
}

export function DaySummary({ summary, supplies }: { summary: DaySummaryData; supplies?: FlaggedSupply[] }) {
  const { toilet, meals, napMinutes, napping } = summary;
  const nap = [napMinutes > 0 && `${napMinutes} min`, napping && "napping now"].filter(Boolean).join(" · ");

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-semibold">Summary</h2>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
        <dt className="font-medium">Toilet</dt>
        <dd>
          {toilet.lastAt
            ? `${toilet.count} ${toilet.count === 1 ? "visit" : "visits"} · last ${formatTime(toilet.lastAt)}`
            : "None"}
        </dd>

        <dt className="font-medium">Meals</dt>
        <dd>
          {meals.length === 0
            ? "None"
            : meals
                .map(
                  (meal) =>
                    `${meal.mealType ? MEAL_TYPE_LABELS[meal.mealType] : "Meal"}: ${meal.amountEaten ? AMOUNT_LABELS[meal.amountEaten] : "?"}`,
                )
                .join(" · ")}
        </dd>

        <dt className="font-medium">Nap</dt>
        <dd>{nap || "None"}</dd>

        {supplies && (
          <>
            <dt className="font-medium">Supplies</dt>
            <dd>
              {supplies.length === 0 ? (
                "All OK"
              ) : (
                <span className="flex flex-wrap gap-1.5 text-sm font-medium">
                  {supplies.map((supply) => (
                    <SupplyBadge key={supply.name} {...supply} />
                  ))}
                </span>
              )}
            </dd>
          </>
        )}
      </dl>
    </section>
  );
}

// Time, title, detail, "edited" tag and "by Riley"; the caller wraps it (a link for RBTs' own entries)
export function EntryRow({ entry, showAuthor }: { entry: DayEntry; showAuthor: boolean }) {
  const { title, detail } = describeEntry(entry);
  return (
    <>
      <span className="w-18 shrink-0 text-sm text-gray-600">{formatTime(entry.occurredAt)}</span>
      <span className="flex min-w-0 grow flex-col">
        <span className="font-medium">
          {title}
          {entry.editedAt && (
            <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-normal text-gray-600">edited</span>
          )}
        </span>
        {detail && <span className="text-sm text-gray-600">{detail}</span>}
        {showAuthor && <span className="text-sm text-gray-600">by {entry.author.name.split(" ")[0]}</span>}
      </span>
    </>
  );
}
