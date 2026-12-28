"use client";

import {
  ArrowDown,
  ArrowUp,
  Download,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { CategoryIcon } from "@/components/category-icon";
import { useFinance } from "@/components/finance-provider";
import { parseTransactionsCsv } from "@/lib/csv-import";
import { formatINR, formatShortDate, formatSignedINR } from "@/lib/format";
import { CATEGORIES } from "@/lib/mock-data";
import type { CategoryId, TransactionType } from "@/lib/types";

type DateSortOrder = "desc" | "asc";

interface TransactionsTableProps {
  title?: string;
  subtitle?: string;
  defaultScope?: "month" | "all";
  showSummaryStrip?: boolean;
  showViewAllLink?: boolean;
  compact?: boolean;
}

export function TransactionsTable({
  title = "Transactions",
  subtitle = "Search, filter by category, and sort by date",
  defaultScope = "month",
  showSummaryStrip = false,
  showViewAllLink = false,
  compact = false,
}: TransactionsTableProps) {
  const {
    transactions,
    selectedMonth,
    selectedDate,
    deleteTransaction,
    openAddModal,
    importTransactions,
    notify,
  } = useFinance();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | CategoryId>("all");
  const [scope, setScope] = useState<"month" | "all">(defaultScope);
  const [sortOrder, setSortOrder] = useState<DateSortOrder>("desc");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return transactions
      .filter((tx) => {
        if (scope === "all") return true;
        return selectedDate ? tx.date === selectedDate : tx.date.startsWith(selectedMonth);
      })
      .filter((tx) => (typeFilter === "all" ? true : tx.type === typeFilter))
      .filter((tx) => (categoryFilter === "all" ? true : tx.category === categoryFilter))
      .filter((tx) =>
        q
          ? tx.merchant.toLowerCase().includes(q) ||
          tx.description.toLowerCase().includes(q) ||
          CATEGORIES[tx.category].label.toLowerCase().includes(q)
          : true,
      )
      .sort((a, b) => {
        const diff = a.date.localeCompare(b.date);
        if (diff !== 0) return sortOrder === "desc" ? -diff : diff;
        return sortOrder === "desc" ? b.id.localeCompare(a.id) : a.id.localeCompare(b.id);
      });
  }, [transactions, scope, selectedMonth, selectedDate, typeFilter, categoryFilter, query, sortOrder]);

  const totals = useMemo(() => {
    const income = filtered
      .filter((tx) => tx.type === "income")
      .reduce((sum, tx) => sum + tx.amount, 0);
    const expenses = filtered
      .filter((tx) => tx.type === "expense")
      .reduce((sum, tx) => sum + tx.amount, 0);
    return { income, expenses, net: income - expenses };
  }, [filtered]);

  const toggleSortOrder = () => {
    setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"));
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const result = await parseTransactionsCsv(file);
    if (result.error) {
      notify("error", result.error);
      return;
    }
    importTransactions(result.transactions, result.skipped);
  };

  const handleExportCsv = () => {
    const header = [
      "Date",
      "Title",
      "Description",
      "Category",
      "Account",
      "Type",
      "Amount (INR)",
      "Status",
    ];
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

  const SortIcon = sortOrder === "desc" ? ArrowDown : ArrowUp;

  return (
    <div className="space-y-5">
      {showSummaryStrip ? (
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
              className={`mt-1 font-display text-xl font-bold tabular-nums ${totals.net >= 0 ? "text-positive" : "text-rose-400"
                }`}
            >
              {totals.net >= 0 ? "+" : ""}
              {formatINR(totals.net)}
            </p>
          </div>
        </section>
      ) : null}

      <section className="surface-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-ink">{title}</h2>
            <p className="mt-0.5 text-xs text-muted">
              {subtitle} ({filtered.length} {filtered.length === 1 ? "entry" : "entries"})
            </p>
          </div>

          <div className="flex items-center gap-2">
            {showViewAllLink ? (
              <Link
                href="/transactions"
                className="inline-flex h-9 items-center rounded-xl border border-line px-3 text-xs font-semibold text-accent transition-colors hover:border-accent/50 hover:bg-accent/10"
              >
                Full view
              </Link>
            ) : null}
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent/15 px-3 text-xs font-semibold text-[#cbd5ff] ring-1 ring-accent/35 transition-colors hover:bg-accent/25"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Transaction
            </button>
          </div>
        </div>

        {/* Search, Filter & Date Sort Toolbar */}
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, note, or category..."
              aria-label="Search transactions"
              className="h-10 w-full rounded-xl border border-line bg-canvas/70 pr-3 pl-9 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as "all" | CategoryId)}
              aria-label="Filter by category"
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

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as "all" | TransactionType)}
              aria-label="Filter by type"
              className="h-10 rounded-xl border border-line bg-canvas/70 px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
            >
              <option value="all" className="bg-panel text-ink">
                All types
              </option>
              <option value="expense" className="bg-panel text-ink">
                Expense
              </option>
              <option value="income" className="bg-panel text-ink">
                Income
              </option>
            </select>

            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as "month" | "all")}
              aria-label="Filter by date range"
              className="h-10 rounded-xl border border-line bg-canvas/70 px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
            >
              <option value="month" className="bg-panel text-ink">
                {selectedDate ? `Selected (${formatShortDate(selectedDate)})` : "Selected month"}
              </option>
              <option value="all" className="bg-panel text-ink">
                All months
              </option>
            </select>

            <button
              type="button"
              onClick={toggleSortOrder}
              aria-label={`Sort by date (${sortOrder === "desc" ? "newest first" : "oldest first"})`}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-panel-elevated px-3 text-xs font-semibold text-ink transition-colors hover:border-accent/60"
            >
              <SortIcon className="h-3.5 w-3.5 text-accent" />
              {sortOrder === "desc" ? "Newest" : "Oldest"}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Upload CSV file"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Upload CSV with Date, Description, Amount columns"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-panel-elevated px-3 text-xs font-semibold text-ink transition-colors hover:border-accent/60 hover:text-white"
            >
              <Upload className="h-3.5 w-3.5 text-accent" />
              Import CSV
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-panel-elevated px-3 text-xs font-semibold text-ink transition-colors hover:border-accent/60 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Responsive Table */}
        <div className={`mt-5 overflow-x-auto ${compact ? "max-h-[420px] overflow-y-auto" : ""}`}>
          <table className="w-full min-w-[660px] border-collapse text-left text-sm">
            <thead className="sticky top-0 z-10 bg-panel">
              <tr className="border-b border-line text-[11px] font-semibold tracking-wider text-muted uppercase">
                <th className="py-2.5 pl-2">Title</th>
                <th className="py-2.5">Category</th>
                <th className="py-2.5">Type</th>
                <th className="py-2.5">
                  <button
                    type="button"
                    onClick={toggleSortOrder}
                    className="inline-flex items-center gap-1 uppercase transition-colors hover:text-ink"
                  >
                    Date
                    <SortIcon className="h-3.5 w-3.5 text-accent" />
                  </button>
                </th>
                <th className="py-2.5">Status</th>
                <th className="py-2.5 text-right">Amount</th>
                <th className="w-10 py-2.5 pr-2 text-right">
                  <span className="sr-only">Delete</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-muted">
                    No transactions match your search or filters.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => (
                  <tr
                    key={tx.id}
                    className="transition-colors hover:bg-panel-elevated/60"
                  >
                    <td className="py-3 pl-2">
                      <div className="flex items-center gap-3">
                        <CategoryIcon category={tx.category} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">
                            {tx.merchant}
                          </p>
                          <p className="truncate text-xs text-muted">
                            {tx.description} · {tx.account}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3">
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium"
                        style={{
                          backgroundColor: `${CATEGORIES[tx.category].color}1a`,
                          color: CATEGORIES[tx.category].color,
                        }}
                      >
                        {CATEGORIES[tx.category].label}
                      </span>
                    </td>
                    <td className="py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${tx.type === "income"
                            ? "bg-positive/12 text-positive"
                            : "bg-accent/12 text-[#a8b8ff]"
                          }`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td className="py-3 text-xs text-muted tabular-nums">
                      {formatShortDate(tx.date)}
                    </td>
                    <td className="py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${tx.status === "cleared"
                            ? "bg-positive/12 text-positive"
                            : "bg-warning/15 text-warning"
                          }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td
                      className={`py-3 text-right font-semibold tabular-nums ${tx.type === "income" ? "text-positive" : "text-ink"
                        }`}
                    >
                      {formatSignedINR(tx.amount, tx.type)}
                    </td>
                    <td className="py-3 pr-2 text-right">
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

