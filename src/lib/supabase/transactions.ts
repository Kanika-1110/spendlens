import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  BudgetLimit,
  CategoryId,
  Transaction,
  TransactionType,
} from "@/lib/types";

interface DbTransactionRow {
  id: string;
  user_id: string;
  date: string;
  merchant: string;
  description: string;
  category: CategoryId;
  account: string;
  amount: number | string;
  type: TransactionType;
  status: "cleared" | "pending";
  source: "demo" | "plaid" | "csv" | "manual";
}

interface DbBudgetRow {
  category: BudgetLimit["category"];
  monthly_limit: number | string;
}

function mapTransactionRow(row: DbTransactionRow): Transaction {
  return {
    id: row.id,
    date: row.date.slice(0, 10),
    merchant: row.merchant,
    description: row.description,
    category: row.category,
    account: row.account,
    amount: Number(row.amount),
    type: row.type,
    status: row.status,
    source: row.source,
  };
}

export async function fetchUserTransactions(
  client: SupabaseClient,
  userId: string,
): Promise<Transaction[]> {
  const { data, error } = await client
    .from("transactions")
    .select(
      "id, user_id, date, merchant, description, category, account, amount, type, status, source",
    )
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as DbTransactionRow[]).map(mapTransactionRow);
}

export async function insertUserTransaction(
  client: SupabaseClient,
  userId: string,
  input: Omit<Transaction, "id">,
): Promise<Transaction> {
  const { data, error } = await client
    .from("transactions")
    .insert({
      user_id: userId,
      date: input.date,
      merchant: input.merchant,
      description: input.description,
      category: input.category,
      account: input.account,
      amount: input.amount,
      type: input.type,
      status: input.status,
      source: input.source,
    })
    .select(
      "id, user_id, date, merchant, description, category, account, amount, type, status, source",
    )
    .single();

  if (error) throw new Error(error.message);
  return mapTransactionRow(data as DbTransactionRow);
}

export async function insertUserTransactionsBulk(
  client: SupabaseClient,
  userId: string,
  rows: Array<Omit<Transaction, "id">>,
): Promise<Transaction[]> {
  if (rows.length === 0) return [];

  const payload = rows.map((row) => ({
    user_id: userId,
    date: row.date,
    merchant: row.merchant,
    description: row.description,
    category: row.category,
    account: row.account,
    amount: row.amount,
    type: row.type,
    status: row.status,
    source: row.source,
  }));

  const { data, error } = await client
    .from("transactions")
    .insert(payload)
    .select(
      "id, user_id, date, merchant, description, category, account, amount, type, status, source",
    );

  if (error) throw new Error(error.message);
  return ((data ?? []) as DbTransactionRow[]).map(mapTransactionRow);
}

export async function replaceUserDemoTransactions(
  client: SupabaseClient,
  userId: string,
  rows: Array<Omit<Transaction, "id">>,
): Promise<Transaction[]> {
  const { error: deleteError } = await client
    .from("transactions")
    .delete()
    .eq("user_id", userId)
    .eq("source", "demo");

  if (deleteError) throw new Error(deleteError.message);
  return insertUserTransactionsBulk(client, userId, rows);
}

export async function deleteUserTransaction(
  client: SupabaseClient,
  userId: string,
  transactionId: string,
): Promise<void> {
  const { error } = await client
    .from("transactions")
    .delete()
    .eq("id", transactionId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
}

export async function fetchUserBudgets(
  client: SupabaseClient,
  userId: string,
): Promise<BudgetLimit[]> {
  const { data, error } = await client
    .from("budgets")
    .select("category, monthly_limit")
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
  return ((data ?? []) as DbBudgetRow[]).map((row) => ({
    category: row.category,
    monthlyLimit: Number(row.monthly_limit),
  }));
}

export async function upsertUserBudget(
  client: SupabaseClient,
  userId: string,
  category: BudgetLimit["category"],
  monthlyLimit: number,
): Promise<void> {
  const { error } = await client.from("budgets").upsert(
    {
      user_id: userId,
      category,
      monthly_limit: monthlyLimit,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,category" },
  );

  if (error) throw new Error(error.message);
}

