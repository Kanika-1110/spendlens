"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import { useFinance } from "@/components/finance-provider";
import { formatShortDate, formatSignedINR } from "@/lib/format";
import { CATEGORIES } from "@/lib/mock-data";

export function RecentTransactions() {
  const { transactions, selectedMonth } = useFinance();

  const recent = transactions
    .filter((tx) => tx.date.startsWith(selectedMonth))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  return (
    <article className="surface-card flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-ink">
            Recent Transactions
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Latest activity for the selected month
          </p>
        </div>
        <Link
          href="/transactions"
          className="inline-flex items-center gap-1 text-xs font-semibold text-accent transition-colors hover:text-[#8ea5ff]"
        >
          View all
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {recent.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-12 text-sm text-muted">
          No transactions for this month yet.
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-line/70">
          {recent.map((tx) => (
            <li
              key={tx.id}
              className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
            >
              <div className="flex min-w-0 items-center gap-3">
                <CategoryIcon category={tx.category} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {tx.merchant}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {CATEGORIES[tx.category].label} · {formatShortDate(tx.date)}
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <p
                  className={`text-sm font-semibold tabular-nums ${
                    tx.type === "income" ? "text-positive" : "text-ink"
                  }`}
                >
                  {formatSignedINR(tx.amount, tx.type)}
                </p>
                <p className="text-[11px] text-muted capitalize">{tx.status}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

