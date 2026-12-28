"use client";

import type { User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import {
  deleteUserTransaction,
  fetchUserBudgets,
  fetchUserTransactions,
  insertUserTransaction,
  insertUserTransactionsBulk,
  replaceUserDemoTransactions,
  upsertUserBudget,
} from "@/lib/supabase/transactions";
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

interface AuthActionResult {
  error?: string;
}

interface FinanceContextValue {
  accounts: AccountSummary[];
  transactions: Transaction[];
  budgets: BudgetLimit[];
  selectedMonth: string;
  selectedDate: string | null;
  availableMonths: string[];
  summary: SummaryMetrics;
  categoryBreakdown: CategoryBreakdownItem[];
  monthlyCashflow: MonthlyCashflowPoint[];
  budgetStatuses: BudgetStatusItem[];
  setSelectedMonth: (month: string) => void;
  setSelectedDate: (date: string | null) => void;
  addTransaction: (input: NewTransactionInput) => void;
  importTransactions: (rows: Transaction[], skipped?: number) => void;
  loadDemoData: () => void;
  deleteTransaction: (id: string) => void;
  updateBudgetLimit: (category: BudgetLimit["category"], limit: number) => void;
  user: User | null;
  dataMode: "supabase" | "demo";
  supabaseConfigured: boolean;
  isAuthLoading: boolean;
  isSyncing: boolean;
  signInWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  signUpWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  notice: NoticeMessage | null;
  notify: (kind: NoticeMessage["kind"], text: string) => void;
  clearNotice: () => void;
  isAddModalOpen: boolean;
  openAddModal: () => void;
  closeAddModal: () => void;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

function mergeBudgets(remoteBudgets: BudgetLimit[]): BudgetLimit[] {
  if (remoteBudgets.length === 0) return DEFAULT_BUDGETS;
  const remoteMap = new Map(remoteBudgets.map((b) => [b.category, b.monthlyLimit]));
  return DEFAULT_BUDGETS.map((def) => ({
    category: def.category,
    monthlyLimit: remoteMap.get(def.category) ?? def.monthlyLimit,
  }));
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const supabaseConfigured = isSupabaseConfigured();

  const [accounts, setAccounts] = useState<AccountSummary[]>(MOCK_ACCOUNTS);
  const [transactions, setTransactions] = useState<Transaction[]>(MOCK_TRANSACTIONS);
  const [budgets, setBudgets] = useState<BudgetLimit[]>(DEFAULT_BUDGETS);
  const [selectedMonth, setSelectedMonthState] = useState<string>(ACTIVE_MONTH);
  const [selectedDate, setSelectedDateState] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(supabaseConfigured);
  const [isSyncing, setIsSyncing] = useState(false);

  const [notice, setNotice] = useState<NoticeMessage | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dataMode: "supabase" | "demo" = user ? "supabase" : "demo";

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

  const setSelectedMonth = useCallback((month: string) => {
    setSelectedMonthState(month);
    setSelectedDateState(null);
  }, []);

  const setSelectedDate = useCallback((date: string | null) => {
    setSelectedDateState(date);
    if (date) {
      setSelectedMonthState(date.slice(0, 7));
    }
  }, []);

  const hydrateFromSupabase = useCallback(
    async (activeUser: User) => {
      const client = getSupabaseBrowserClient();
      if (!client) return;

      setIsSyncing(true);
      try {
        const [remoteTx, remoteBudgets] = await Promise.all([
          fetchUserTransactions(client, activeUser.id),
          fetchUserBudgets(client, activeUser.id),
        ]);

        setTransactions(remoteTx);
        setBudgets(mergeBudgets(remoteBudgets));

        // Derive live primary account delta from persisted Supabase transactions
        const net = remoteTx.reduce(
          (sum, tx) => sum + (tx.type === "income" ? tx.amount : -tx.amount),
          0,
        );
        setAccounts(
          MOCK_ACCOUNTS.map((acc, idx) =>
            idx === 0 ? { ...acc, balance: net } : { ...acc, balance: 0 },
          ),
        );

        if (remoteTx.length > 0) {
          const latestMonth = remoteTx[0].date.slice(0, 7);
          setSelectedMonthState(latestMonth);
          setSelectedDateState(null);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to load Supabase data.";
        notify("error", msg);
      } finally {
        setIsSyncing(false);
      }
    },
    [notify],
  );

  // Bootstrap Supabase auth session & listen for sign-in / sign-out events
  useEffect(() => {
    const client = getSupabaseBrowserClient();
    if (!client) {
      setIsAuthLoading(false);
      return;
    }

    let mounted = true;

    client.auth
      .getUser()
      .then(({ data }) => {
        if (!mounted) return;
        const currentUser = data.user ?? null;
        setUser(currentUser);
        if (currentUser) {
          void hydrateFromSupabase(currentUser);
        }
      })
      .finally(() => {
        if (mounted) setIsAuthLoading(false);
      });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);

      if (nextUser) {
        void hydrateFromSupabase(nextUser);
      } else {
        // Fallback smoothly to Demo Mode when logged out
        setTransactions(MOCK_TRANSACTIONS);
        setAccounts(MOCK_ACCOUNTS);
        setBudgets(DEFAULT_BUDGETS);
        setSelectedMonthState(ACTIVE_MONTH);
        setSelectedDateState(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [hydrateFromSupabase]);

  const availableMonths = useMemo(() => getAvailableMonths(transactions), [transactions]);

  const summary = useMemo(
    () => computeSummaryMetrics(transactions, accounts, selectedMonth, selectedDate),
    [transactions, accounts, selectedMonth, selectedDate],
  );

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(transactions, selectedMonth, selectedDate),
    [transactions, selectedMonth, selectedDate],
  );

  const monthlyCashflow = useMemo(
    () => computeMonthlyCashflow(transactions),
    [transactions],
  );

  const budgetStatuses = useMemo(
    () => computeBudgetStatuses(transactions, budgets, selectedMonth),
    [transactions, budgets, selectedMonth],
  );

  const adjustPrimaryBalance = useCallback((delta: number) => {
    setAccounts((prev) =>
      prev.map((acc, idx) => (idx === 0 ? { ...acc, balance: acc.balance + delta } : acc)),
    );
  }, []);

  const addTransaction = (input: NewTransactionInput) => {
    const client = getSupabaseBrowserClient();
    const balanceDelta = input.type === "income" ? input.amount : -input.amount;
    const txMonth = input.date.slice(0, 7);

    if (user && client) {
      setIsSyncing(true);
      void insertUserTransaction(client, user.id, { ...input, source: "manual" })
        .then((created) => {
          setTransactions((prev) => [created, ...prev]);
          adjustPrimaryBalance(balanceDelta);
          if (txMonth !== selectedMonth) setSelectedMonth(txMonth);
          notify("success", `Saved "${created.merchant}" to Supabase.`);
        })
        .catch((err) => {
          notify("error", err instanceof Error ? err.message : "Could not save transaction.");
        })
        .finally(() => setIsSyncing(false));
      return;
    }

    const newTx: Transaction = {
      id: `tx-manual-${Date.now()}`,
      ...input,
      source: "manual",
    };

    setTransactions((prev) => [newTx, ...prev]);
    adjustPrimaryBalance(balanceDelta);
    if (txMonth !== selectedMonth) {
      setSelectedMonth(txMonth);
    }
    notify("success", `Added "${input.merchant}" (Demo Mode).`);
  };

  const importTransactions = (rows: Transaction[], skipped = 0) => {
    if (rows.length === 0) return;

    const client = getSupabaseBrowserClient();
    const skippedText =
      skipped > 0 ? ` (${skipped} invalid row${skipped === 1 ? "" : "s"} skipped)` : "";

    if (user && client) {
      setIsSyncing(true);
      const payload = rows.map(({ id: _unused, ...rest }) => {
        void _unused;
        return { ...rest, source: "csv" as const };
      });
      void insertUserTransactionsBulk(client, user.id, payload)
        .then((inserted) => {
          setTransactions((prev) => [...inserted, ...prev]);
          const netDelta = inserted.reduce(
            (sum, row) => sum + (row.type === "income" ? row.amount : -row.amount),
            0,
          );
          adjustPrimaryBalance(netDelta);
          const latestMonth = inserted
            .map((row) => row.date.slice(0, 7))
            .sort((a, b) => b.localeCompare(a))[0];
          if (latestMonth) setSelectedMonth(latestMonth);
          notify(
            "success",
            `Synced ${inserted.length} CSV transaction${inserted.length === 1 ? "" : "s"} to Supabase${skippedText}.`,
          );
        })
        .catch((err) => {
          notify("error", err instanceof Error ? err.message : "CSV upload failed.");
        })
        .finally(() => setIsSyncing(false));
      return;
    }

    setTransactions((prev) => [...rows, ...prev]);
    const netDelta = rows.reduce(
      (sum, row) => sum + (row.type === "income" ? row.amount : -row.amount),
      0,
    );
    adjustPrimaryBalance(netDelta);

    const latestMonth = rows
      .map((row) => row.date.slice(0, 7))
      .sort((a, b) => b.localeCompare(a))[0];
    if (latestMonth) {
      setSelectedMonth(latestMonth);
    }

    notify(
      "success",
      `Imported ${rows.length} CSV transaction${rows.length === 1 ? "" : "s"}${skippedText}.`,
    );
  };

  const loadDemoData = () => {
    const client = getSupabaseBrowserClient();

    if (user && client) {
      setIsSyncing(true);
      const payload = STUDENT_PRO_DEMO_TRANSACTIONS.map(({ id: _unused, ...rest }) => {
        void _unused;
        return { ...rest, source: "demo" as const };
      });
      void replaceUserDemoTransactions(client, user.id, payload)
        .then(() => hydrateFromSupabase(user))
        .then(() => {
          setSelectedMonth(ACTIVE_MONTH);
          notify("success", "Seeded 25 demo transactions into your Supabase database.");
        })
        .catch((err) => {
          notify("error", err instanceof Error ? err.message : "Failed to load demo data.");
        })
        .finally(() => setIsSyncing(false));
      return;
    }

    setTransactions(STUDENT_PRO_DEMO_TRANSACTIONS);
    setAccounts(MOCK_ACCOUNTS);
    setBudgets(DEFAULT_BUDGETS);
    setSelectedMonth(ACTIVE_MONTH);
    notify("success", "Loaded 25 student, hostel & intern demo transactions.");
  };

  const deleteTransaction = (id: string) => {
    const target = transactions.find((tx) => tx.id === id);
    const client = getSupabaseBrowserClient();

    if (user && client) {
      setIsSyncing(true);
      void deleteUserTransaction(client, user.id, id)
        .then(() => {
          setTransactions((prev) => prev.filter((tx) => tx.id !== id));
          if (target) {
            const reversal = target.type === "income" ? -target.amount : target.amount;
            adjustPrimaryBalance(reversal);
          }
          notify("success", "Deleted transaction from Supabase.");
        })
        .catch((err) => {
          notify("error", err instanceof Error ? err.message : "Failed to delete transaction.");
        })
        .finally(() => setIsSyncing(false));
      return;
    }

    if (target && target.source === "manual") {
      const reversal = target.type === "income" ? -target.amount : target.amount;
      adjustPrimaryBalance(reversal);
    }
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
  };

  const updateBudgetLimit = (category: BudgetLimit["category"], limit: number) => {
    const safeLimit = Math.max(0, limit);
    setBudgets((prev) =>
      prev.map((item) =>
        item.category === category ? { ...item, monthlyLimit: safeLimit } : item,
      ),
    );

    const client = getSupabaseBrowserClient();
    if (user && client) {
      void upsertUserBudget(client, user.id, category, safeLimit)
        .then(() => {
          notify("success", "Saved budget limit to Supabase.");
        })
        .catch((err) => {
          notify("error", err instanceof Error ? err.message : "Failed to save budget.");
        });
    }
  };

  const signInWithEmail = async (
    email: string,
    password: string,
  ): Promise<AuthActionResult> => {
    const client = getSupabaseBrowserClient();
    if (!client) return { error: "Supabase is not configured yet." };

    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    notify("success", "Signed in! Loading your Supabase transactions.");
    return {};
  };

  const signUpWithEmail = async (
    email: string,
    password: string,
  ): Promise<AuthActionResult> => {
    const client = getSupabaseBrowserClient();
    if (!client) return { error: "Supabase is not configured yet." };

    const { data, error } = await client.auth.signUp({ email, password });
    if (error) return { error: error.message };

    if (!data.session) {
      notify("success", "Account created! Check your email to confirm, then sign in.");
    } else {
      notify("success", "Account created and synced with Supabase.");
    }
    return {};
  };

  const signOut = async () => {
    const client = getSupabaseBrowserClient();
    if (!client) return;
    await client.auth.signOut();
    notify("success", "Signed out. Switched back to Demo Mode.");
  };

  const value: FinanceContextValue = {
    accounts,
    transactions,
    budgets,
    selectedMonth,
    selectedDate,
    availableMonths,
    summary,
    categoryBreakdown,
    monthlyCashflow,
    budgetStatuses,
    setSelectedMonth,
    setSelectedDate,
    addTransaction,
    importTransactions,
    loadDemoData,
    deleteTransaction,
    updateBudgetLimit,
    user,
    dataMode,
    supabaseConfigured,
    isAuthLoading,
    isSyncing,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    notice,
    notify,
    clearNotice,
    isAddModalOpen,
    openAddModal: () => setIsAddModalOpen(true),
    closeAddModal: () => setIsAddModalOpen(false),
    isAuthModalOpen,
    openAuthModal: () => setIsAuthModalOpen(true),
    closeAuthModal: () => setIsAuthModalOpen(false),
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
