import { formatMonthLabel } from "./format";
import { ACTIVE_MONTH, CATEGORIES, PREVIOUS_MONTH } from "./mock-data";
import type {
  AccountSummary,
  BudgetLimit,
  BudgetStatusItem,
  CategoryBreakdownItem,
  CategoryId,
  MonthlyCashflowPoint,
  SummaryMetrics,
  Transaction,
} from "./types";

function monthOf(isoDate: string): string {
  return isoDate.slice(0, 7);
}

function percentDelta(current: number, previous: number): number {
  if (previous === 0) return 0;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function getAvailableMonths(transactions: Transaction[]): string[] {
  const unique = new Set(transactions.map((t) => monthOf(t.date)));
  return Array.from(unique).sort((a, b) => b.localeCompare(a));
}

export function computeSummaryMetrics(
  transactions: Transaction[],
  accounts: AccountSummary[],
  selectedMonth = ACTIVE_MONTH,
  selectedDate: string | null = null,
): SummaryMetrics {
  const balance = accounts.reduce((sum, acc) => sum + acc.balance, 0);

  const current = selectedDate
    ? transactions.filter((t) => t.date === selectedDate)
    : transactions.filter((t) => monthOf(t.date) === selectedMonth);

  const previous = selectedDate
    ? transactions.filter((t) => t.date === getPreviousDateKey(selectedDate))
    : transactions.filter(
        (t) =>
          monthOf(t.date) ===
          (selectedMonth === ACTIVE_MONTH
            ? PREVIOUS_MONTH
            : getPreviousMonthKey(selectedMonth)),
      );

  const income = current
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);
  const expenses = current
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);
  const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0;

  const prevIncome = previous
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);
  const prevExpenses = previous
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);
  const prevSavingsRate =
    prevIncome > 0 ? ((prevIncome - prevExpenses) / prevIncome) * 100 : 0;

  const netSavings = income - expenses;
  const previousBalance = balance - netSavings;

  return {
    balance,
    income,
    expenses,
    savingsRate,
    balanceDelta: percentDelta(balance, previousBalance),
    incomeDelta: percentDelta(income, prevIncome),
    expensesDelta: percentDelta(expenses, prevExpenses),
    savingsRateDelta: savingsRate - prevSavingsRate,
  };
}

export function computeCategoryBreakdown(
  transactions: Transaction[],
  selectedMonth = ACTIVE_MONTH,
  selectedDate: string | null = null,
): CategoryBreakdownItem[] {
  const filteredExpenses = transactions.filter((t) => {
    if (t.type !== "expense") return false;
    return selectedDate ? t.date === selectedDate : monthOf(t.date) === selectedMonth;
  });
  const total = filteredExpenses.reduce((sum, t) => sum + t.amount, 0);

  const totals = new Map<CategoryId, number>();
  for (const tx of filteredExpenses) {
    totals.set(tx.category, (totals.get(tx.category) ?? 0) + tx.amount);
  }

  return Array.from(totals.entries())
    .map(([id, value]) => ({
      id,
      name: CATEGORIES[id].label,
      value,
      color: CATEGORIES[id].color,
      percentage: total > 0 ? (value / total) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value);
}

export function computeMonthlyCashflow(transactions: Transaction[]): MonthlyCashflowPoint[] {
  const map = new Map<string, { income: number; expenses: number }>();

  for (const tx of transactions) {
    const key = monthOf(tx.date);
    const entry = map.get(key) ?? { income: 0, expenses: 0 };
    if (tx.type === "income") {
      entry.income += tx.amount;
    } else {
      entry.expenses += tx.amount;
    }
    map.set(key, entry);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, totals]) => ({
      monthKey,
      month: formatMonthLabel(monthKey),
      income: totals.income,
      expenses: totals.expenses,
      savings: totals.income - totals.expenses,
    }));
}

export function computeBudgetStatuses(
  transactions: Transaction[],
  budgets: BudgetLimit[],
  selectedMonth = ACTIVE_MONTH,
): BudgetStatusItem[] {
  const monthExpenses = transactions.filter(
    (t) => monthOf(t.date) === selectedMonth && t.type === "expense",
  );

  const spentByCategory = new Map<string, number>();
  for (const tx of monthExpenses) {
    spentByCategory.set(tx.category, (spentByCategory.get(tx.category) ?? 0) + tx.amount);
  }

  return budgets.map((budget) => {
    const meta = CATEGORIES[budget.category];
    const spent = spentByCategory.get(budget.category) ?? 0;
    const percentage = budget.monthlyLimit > 0 ? (spent / budget.monthlyLimit) * 100 : 0;

    return {
      category: budget.category,
      label: meta.label,
      color: meta.color,
      spent,
      limit: budget.monthlyLimit,
      percentage,
      remaining: budget.monthlyLimit - spent,
    };
  });
}

function getPreviousMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(year, (month ?? 1) - 2, 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function getPreviousDateKey(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(year, (month ?? 1) - 1, (day ?? 1) - 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

