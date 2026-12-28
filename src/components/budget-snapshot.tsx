"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useFinance } from "@/components/finance-provider";
import { formatINR } from "@/lib/format";

export function BudgetSnapshot() {
  const { budgetStatuses } = useFinance();
  const topBudgets = [...budgetStatuses]
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 5);

  return (
    <article className="surface-card flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-ink">
            Budget Overview
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Top category limits this month
          </p>
        </div>
        <Link
          href="/budgets"
          className="inline-flex items-center gap-1 text-xs font-semibold text-accent transition-colors hover:text-[#8ea5ff]"
        >
          Manage
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <ul className="mt-5 space-y-4">
        {topBudgets.map((item) => {
          const isOver = item.percentage > 100;
          const clampedWidth = Math.min(item.percentage, 100);

          return (
            <li key={item.category} className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 font-medium text-ink">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.label}
                </span>
                <span className="tabular-nums text-muted">
                  <strong className={isOver ? "text-rose-400" : "text-ink"}>
                    {formatINR(item.spent)}
                  </strong>{" "}
                  / {formatINR(item.limit)}
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-[#2a3142]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${clampedWidth}%`,
                    backgroundColor: isOver ? "#fb7185" : item.color,
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </article>
  );
}

