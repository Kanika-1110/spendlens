"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import {
  computeBudgetStatuses,
  computeCategoryBreakdown,
  computeMonthlyCashflow,
  computeSummaryMetrics,
  getAvailableMonths,
} from "@/lib/analytics";
import {
  ACTIVE_MONTH,
  DEFAULT_BUDGETS,
  MOCK_ACCOUNTS,
  MOCK_TRANSACTIONS,
  STUDENT_PRO_DEMO_TRANSACTIONS,
} from "@/lib/mock-data";
import type {
  AccountSummary,
  BudgetLimit,
  BudgetStatusItem,
  CategoryBreakdownItem,
  CategoryId,
  MonthlyCashflowPoint,
  SummaryMetrics,
  Transaction,
  TransactionType,
} from "@/lib/types";

export interface NewTransactionInput {
  date: string;
  merchant: string;
  description: string;
  category: CategoryId;
  account: string;
  amount: number;
  type: TransactionType;
  status: "cleared" | "pending";
}

export interface NoticeMessage {
  kind: "success" | "error";
  text: string;
}

interface FinanceContextValue {
  accounts: AccountSummary[];
  transactions: Transaction[];
  budgets: BudgetLimit[];
  selectedMonth: string;
  availableMonths: string[];
  summary: SummaryMetrics;
  categoryBreakdown: CategoryBreakdownItem[];
  monthlyCashflow: MonthlyCashflowPoint[];
  budgetStatuses: BudgetStatusItem[];
  setSelectedMonth: (month: string) => void;
  addTransaction: (input: NewTransactionInput) => void;
  importTransactions: (rows: Transaction[], skipped?: number) => void;
  loadDemoData: () => void;
  deleteTransaction: (id: string) => void;
  updateBudgetLimit: (category: BudgetLimit["category"], limit: number) => void;
  notice: NoticeMessage | null;
  notify: (kind: NoticeMessage["kind"], text: string) => void;
  clearNotice: () => void;
  isAddModalOpen: boolean;
  openAddModal: () => void;
  closeAddModal: () => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [accounts, setAccounts] = useState<AccountSummary[]>(MOCK_ACCOUNTS);
  const [transactions, setTransactions] = useState<Transaction[]>(MOCK_TRANSACTIONS);
  const [budgets, setBudgets] = useState<BudgetLimit[]>(DEFAULT_BUDGETS);
  const [selectedMonth, setSelectedMonth] = useState<string>(ACTIVE_MONTH);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [notice, setNotice] = useState<NoticeMessage | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearNotice = useCallback(() => {
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
    setNotice(null);
  }, []);

  const notify = useCallback((kind: NoticeMessage["kind"], text: string) => {
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    setNotice({ kind, text });
    noticeTimerRef.current = setTimeout(() => {
      setNotice(null);
      noticeTimerRef.current = null;
    }, 4500);
  }, []);

  const availableMonths = useMemo(() => getAvailableMonths(transactions), [transactions]);

  const summary = useMemo(
    () => computeSummaryMetrics(transactions, accounts, selectedMonth),
    [transactions, accounts, selectedMonth],
  );

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(transactions, selectedMonth),
    [transactions, selectedMonth],
  );

  const monthlyCashflow = useMemo(
    () => computeMonthlyCashflow(transactions),
    [transactions],
  );

  const budgetStatuses = useMemo(
    () => computeBudgetStatuses(transactions, budgets, selectedMonth),
    [transactions, budgets, selectedMonth],
  );

  const addTransaction = (input: NewTransactionInput) => {
    const newTx: Transaction = {
      id: `tx-manual-${Date.now()}`,
      ...input,
      source: "manual",
    };

    setTransactions((prev) => [newTx, ...prev]);

    // Keep the primary savings account balance responsive when adding manual entries.
    setAccounts((prev) =>
      prev.map((acc, index) => {
        if (index !== 0) return acc;
        const delta = input.type === "income" ? input.amount : -input.amount;
        return { ...acc, balance: acc.balance + delta };
      }),
    );

    const txMonth = input.date.slice(0, 7);
    if (txMonth !== selectedMonth) {
      setSelectedMonth(txMonth);
    }

    notify("success", `Added "${input.merchant}" (${input.type})`);
  };

  const importTransactions = (rows: Transaction[], skipped = 0) => {
    if (rows.length === 0) return;

    setTransactions((prev) => [...rows, ...prev]);

    const netDelta = rows.reduce(
      (sum, row) => sum + (row.type === "income" ? row.amount : -row.amount),
      0,
    );
    setAccounts((prev) =>
      prev.map((acc, index) =>
        index === 0 ? { ...acc, balance: acc.balance + netDelta } : acc,
      ),
    );

    const latestMonth = rows
      .map((row) => row.date.slice(0, 7))
      .sort((a, b) => b.localeCompare(a))[0];
    if (latestMonth) {
      setSelectedMonth(latestMonth);
    }

    const skippedText = skipped > 0 ? ` (${skipped} invalid row${skipped === 1 ? "" : "s"} skipped)` : "";
    notify(
      "success",
      `Imported ${rows.length} CSV transaction${rows.length === 1 ? "" : "s"}${skippedText}.`,
    );
  };

  const loadDemoData = () => {
    setTransactions(STUDENT_PRO_DEMO_TRANSACTIONS);
    setAccounts([
      {
        id: "demo-acc-hdfc",
        name: "UPI Checking",
        institution: "HDFC Bank",
        mask: "4821",
        type: "checking",
        balance: 64200,
      },
      {
        id: "demo-acc-sbi",
        name: "Student Savings",
        institution: "SBI",
        mask: "3319",
        type: "savings",
        balance: 28500,
      },
      {
        id: "demo-acc-axis",
        name: "Ace Credit Card",
        institution: "Axis Bank",
        mask: "2177",
        type: "credit",
        balance: -4358,
      },
    ]);
    setBudgets([
      { category: "housing", monthlyLimit: 13000 },
      { category: "food", monthlyLimit: 3500 },
      { category: "transport", monthlyLimit: 2000 },
      { category: "shopping", monthlyLimit: 4000 },
      { category: "utilities", monthlyLimit: 2500 },
      { category: "health", monthlyLimit: 2000 },
      { category: "entertainment", monthlyLimit: 1200 },
    ]);
    setSelectedMonth(ACTIVE_MONTH);
    notify("success", "Loaded 25 realistic Indian student/professional demo transactions.");
  };

  const deleteTransaction = (id: string) => {
    setTransactions((prev) => {
      const target = prev.find((tx) => tx.id === id);
      if (target && target.source === "manual") {
        setAccounts((accPrev) =>
          accPrev.map((acc, index) => {
            if (index !== 0) return acc;
            const reversal = target.type === "income" ? -target.amount : target.amount;
            return { ...acc, balance: acc.balance + reversal };
          }),
        );
      }
      return prev.filter((tx) => tx.id !== id);
    });
  };

  const updateBudgetLimit = (category: BudgetLimit["category"], limit: number) => {
    setBudgets((prev) =>
      prev.map((item) =>
        item.category === category ? { ...item, monthlyLimit: Math.max(0, limit) } : item,
      ),
    );
  };

  const value: FinanceContextValue = {
    accounts,
    transactions,
    budgets,
    selectedMonth,
    availableMonths,
    summary,
    categoryBreakdown,
    monthlyCashflow,
    budgetStatuses,
    setSelectedMonth,
    addTransaction,
    importTransactions,
    loadDemoData,
    deleteTransaction,
    updateBudgetLimit,
    notice,
    notify,
    clearNotice,
    isAddModalOpen,
    openAddModal: () => setIsAddModalOpen(true),
    closeAddModal: () => setIsAddModalOpen(false),
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error("useFinance must be used inside FinanceProvider.");
  }
  return ctx;
}

