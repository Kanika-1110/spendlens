"use client";

import { AlertTriangle, Check, CheckCircle2, Pencil } from "lucide-react";
import { useState } from "react";
import { CategoryIcon } from "@/components/category-icon";
import { useFinance } from "@/components/finance-provider";
import { formatINR } from "@/lib/format";
import type { BudgetLimit } from "@/lib/types";

export default function BudgetsPage() {
  const { budgetStatuses, updateBudgetLimit } = useFinance();
  const [editingCategory, setEditingCategory] = useState<BudgetLimit["category"] | null>(null);
  const [draftLimit, setDraftLimit] = useState("");

  const totalBudget = budgetStatuses.reduce((sum, item) => sum + item.limit, 0);
  const totalSpent = budgetStatuses.reduce((sum, item) => sum + item.spent, 0);
  const totalRemaining = totalBudget - totalSpent;
  const overallPercent = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  const startEditing = (category: BudgetLimit["category"], currentLimit: number) => {
    setEditingCategory(category);
    setDraftLimit(String(currentLimit));
  };

  const saveLimit = (category: BudgetLimit["category"]) => {
    const parsed = Number(draftLimit);
    if (Number.isFinite(parsed) && parsed >= 0) {
      updateBudgetLimit(category, Math.round(parsed));
    }
    setEditingCategory(null);
  };

  return (
    <div className="space-y-6">
      {/* Overall Budget Summary */}
      <section className="surface-card p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-muted">Total Monthly Budget</p>
            <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums">
              {formatINR(totalBudget)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted">Spent So Far</p>
            <p className="mt-1 font-display text-2xl font-bold text-accent tabular-nums">
              {formatINR(totalSpent)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted">
              {totalRemaining >= 0 ? "Remaining Allowance" : "Over Budget By"}
            </p>
            <p
              className={`mt-1 font-display text-2xl font-bold tabular-nums ${
                totalRemaining >= 0 ? "text-positive" : "text-rose-400"
              }`}
            >
              {formatINR(Math.abs(totalRemaining))}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-xs text-muted">
            <span>Overall monthly utilization</span>
            <span className="font-semibold text-ink tabular-nums">
              {overallPercent.toFixed(1)}%
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#2a3142]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(overallPercent, 100)}%`,
                backgroundColor: overallPercent > 100 ? "#fb7185" : "#5e80ff",
              }}
            />
          </div>
        </div>
      </section>

      {/* Category Budget Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {budgetStatuses.map((item) => {
          const isOver = item.percentage > 100;
          const isEditing = editingCategory === item.category;

          return (
            <article key={item.category} className="surface-card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <CategoryIcon category={item.category} />
                  <div>
                    <h2 className="font-display text-sm font-bold text-ink">
                      {item.label}
                    </h2>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium">
                      {isOver ? (
                        <>
                          <AlertTriangle className="h-3 w-3 text-rose-400" />
                          <span className="text-rose-400">
                            Over by {formatINR(Math.abs(item.remaining))}
                          </span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3 w-3 text-positive" />
                          <span className="text-positive">
                            {formatINR(item.remaining)} left
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {!isEditing ? (
                  <button
                    type="button"
                    onClick={() => startEditing(item.category, item.limit)}
                    aria-label={`Edit ${item.label} budget`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:border-accent/60 hover:text-ink"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>

              <div className="mt-5 flex items-baseline justify-between gap-2">
                <span className="font-display text-xl font-bold text-ink tabular-nums">
                  {formatINR(item.spent)}
                </span>
                <span className="text-xs text-muted tabular-nums">
                  {item.percentage.toFixed(0)}% of {formatINR(item.limit)}
                </span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#2a3142]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(item.percentage, 100)}%`,
                    backgroundColor: isOver ? "#fb7185" : item.color,
                  }}
                />
              </div>

              {isEditing ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveLimit(item.category);
                  }}
                  className="mt-4 flex items-center gap-2 border-t border-line/70 pt-3.5"
                >
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={draftLimit}
                    onChange={(e) => setDraftLimit(e.target.value)}
                    aria-label={`Monthly limit for ${item.label}`}
                    className="h-9 flex-1 rounded-lg border border-line bg-canvas/80 px-2.5 text-xs text-ink focus:border-accent focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="inline-flex h-9 items-center gap-1 rounded-lg bg-accent px-3 text-xs font-semibold text-white hover:bg-[#7090ff]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Save
                  </button>
                </form>
              ) : null}
            </article>
          );
        })}
      </section>
    </div>
  );
}

