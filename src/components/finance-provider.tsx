"use client";

import { createContext, useContext, useMemo, useState } from "react";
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
  deleteTransaction: (id: string) => void;
  updateBudgetLimit: (category: BudgetLimit["category"], limit: number) => void;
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
    deleteTransaction,
    updateBudgetLimit,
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

