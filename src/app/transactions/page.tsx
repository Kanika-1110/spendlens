"use client";

import { Download, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { CategoryIcon } from "@/components/category-icon";
import { useFinance } from "@/components/finance-provider";
import { formatINR, formatShortDate, formatSignedINR } from "@/lib/format";
import { CATEGORIES } from "@/lib/mock-data";
import type { CategoryId, TransactionType } from "@/lib/types";

export default function TransactionsPage() {
  const { transactions, selectedMonth, deleteTransaction } = useFinance();

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | CategoryId>("all");
  const [scope, setScope] = useState<"month" | "all">("month");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return transactions
      .filter((tx) => (scope === "month" ? tx.date.startsWith(selectedMonth) : true))
      .filter((tx) => (typeFilter === "all" ? true : tx.type === typeFilter))
      .filter((tx) => (categoryFilter === "all" ? true : tx.category === categoryFilter))
      .filter((tx) =>
        q
          ? tx.merchant.toLowerCase().includes(q) ||
            tx.description.toLowerCase().includes(q) ||
            CATEGORIES[tx.category].label.toLowerCase().includes(q)
          : true,
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, scope, selectedMonth, typeFilter, categoryFilter, query]);

  const totals = useMemo(() => {
    const income = filtered
      .filter((tx) => tx.type === "income")
      .reduce((sum, tx) => sum + tx.amount, 0);
    const expenses = filtered
      .filter((tx) => tx.type === "expense")
      .reduce((sum, tx) => sum + tx.amount, 0);
    return { income, expenses, net: income - expenses };
  }, [filtered]);

  const handleExportCsv = () => {
    const header = ["Date", "Merchant", "Description", "Category", "Account", "Type", "Amount (INR)", "Status"];
    const rows = filtered.map((tx) => [
      tx.date,
      `"${tx.merchant.replace(/"/g, '""')}"`,
      `"${tx.description.replace(/"/g, '""')}"`,
      CATEGORIES[tx.category].label,
      `"${tx.account.replace(/"/g, '""')}"`,
      tx.type,
      String(tx.amount),
      tx.status,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `transactions-${scope === "month" ? selectedMonth : "all"}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Compact Filtered Summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="surface-card p-4">
          <p className="text-xs text-muted">Matching Income</p>
          <p className="mt-1 font-display text-xl font-bold text-positive tabular-nums">
            {formatINR(totals.income)}
          </p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs text-muted">Matching Expenses</p>
          <p className="mt-1 font-display text-xl font-bold text-ink tabular-nums">
            {formatINR(totals.expenses)}
          </p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs text-muted">Net Cashflow ({filtered.length} rows)</p>
          <p
            className={`mt-1 font-display text-xl font-bold tabular-nums ${
              totals.net >= 0 ? "text-positive" : "text-rose-400"
            }`}
          >
            {totals.net >= 0 ? "+" : ""}
            {formatINR(totals.net)}
          </p>
        </div>
      </section>

      {/* Filter Toolbar */}
      <section className="surface-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search merchant, note, or category..."
              className="h-10 w-full rounded-xl border border-line bg-canvas/70 pr-3 pl-9 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as "month" | "all")}
              aria-label="Date scope"
              className="h-10 rounded-xl border border-line bg-canvas/70 px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
            >
              <option value="month" className="bg-panel text-ink">
                Selected month
              </option>
              <option value="all" className="bg-panel text-ink">
                All 6 months
              </option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as "all" | TransactionType)}
              aria-label="Transaction type"
              className="h-10 rounded-xl border border-line bg-canvas/70 px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
            >
              <option value="all" className="bg-panel text-ink">
                All types
              </option>
              <option value="expense" className="bg-panel text-ink">
                Expenses only
              </option>
              <option value="income" className="bg-panel text-ink">
                Income only
              </option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as "all" | CategoryId)}
              aria-label="Transaction category"
              className="h-10 rounded-xl border border-line bg-canvas/70 px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
            >
              <option value="all" className="bg-panel text-ink">
                All categories
              </option>
              {Object.values(CATEGORIES).map((cat) => (
                <option key={cat.id} value={cat.id} className="bg-panel text-ink">
                  {cat.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-panel-elevated px-3.5 text-xs font-semibold text-ink transition-colors hover:border-accent/60 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Responsive Table */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-[11px] font-semibold tracking-wider text-muted uppercase">
                <th className="pb-3 pl-2">Transaction</th>
                <th className="pb-3">Category</th>
                <th className="pb-3">Account</th>
                <th className="pb-3">Date</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Amount</th>
                <th className="w-10 pb-3 pr-2 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-muted">
                    No transactions match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => (
                  <tr
                    key={tx.id}
                    className="transition-colors hover:bg-panel-elevated/60"
                  >
                    <td className="py-3.5 pl-2">
                      <div className="flex items-center gap-3">
                        <CategoryIcon category={tx.category} size="sm" />
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{tx.merchant}</p>
                          <p className="truncate text-xs text-muted">{tx.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                        style={{
                          backgroundColor: `${CATEGORIES[tx.category].color}1a`,
                          color: CATEGORIES[tx.category].color,
                        }}
                      >
                        {CATEGORIES[tx.category].label}
                      </span>
                    </td>
                    <td className="py-3.5 text-xs text-muted">{tx.account}</td>
                    <td className="py-3.5 text-xs text-muted tabular-nums">
                      {formatShortDate(tx.date)}
                    </td>
                    <td className="py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                          tx.status === "cleared"
                            ? "bg-positive/12 text-positive"
                            : "bg-warning/15 text-warning"
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td
                      className={`py-3.5 text-right font-semibold tabular-nums ${
                        tx.type === "income" ? "text-positive" : "text-ink"
                      }`}
                    >
                      {formatSignedINR(tx.amount, tx.type)}
                    </td>
                    <td className="py-3.5 pr-2 text-right">
                      <button
                        type="button"
                        onClick={() => deleteTransaction(tx.id)}
                        aria-label={`Delete ${tx.merchant}`}
                        title="Delete transaction"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-rose-500/15 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

