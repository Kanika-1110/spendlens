export type TransactionType = "income" | "expense";

export type CategoryId =
  | "housing"
  | "food"
  | "transport"
  | "shopping"
  | "utilities"
  | "health"
  | "entertainment"
  | "salary"
  | "freelance";

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  color: string;
  kind: TransactionType;
}

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  merchant: string;
  description: string;
  category: CategoryId;
  account: string;
  amount: number; // Always positive; direction is determined by `type`
  type: TransactionType;
  status: "cleared" | "pending";
  source: "demo" | "plaid" | "csv" | "manual";
}

export interface BudgetLimit {
  category: Exclude<CategoryId, "salary" | "freelance">;
  monthlyLimit: number;
}

export interface AccountSummary {
  id: string;
  name: string;
  institution: string;
  mask: string;
  type: "checking" | "savings" | "credit";
  balance: number;
}

export interface SummaryMetrics {
  balance: number;
  income: number;
  expenses: number;
  savingsRate: number;
  balanceDelta: number;
  incomeDelta: number;
  expensesDelta: number;
  savingsRateDelta: number;
}

export interface CategoryBreakdownItem {
  id: CategoryId;
  name: string;
  value: number;
  color: string;
  percentage: number;
}

export interface MonthlyCashflowPoint {
  monthKey: string;
  month: string;
  income: number;
  expenses: number;
  savings: number;
}

export interface BudgetStatusItem {
  category: Exclude<CategoryId, "salary" | "freelance">;
  label: string;
  color: string;
  spent: number;
  limit: number;
  percentage: number;
  remaining: number;
}

