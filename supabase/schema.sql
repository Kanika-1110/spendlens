-- Personal Finance Dashboard — Supabase PostgreSQL Schema
-- Run this script once in the Supabase SQL Editor (Dashboard -> SQL Editor -> New Query).

create extension if not exists "pgcrypto";

-- 1. Transactions table
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  merchant text not null,
  description text not null default '',
  category text not null check (
    category in (
      'housing',
      'food',
      'transport',
      'shopping',
      'utilities',
      'health',
      'entertainment',
      'salary',
      'freelance'
    )
  ),
  account text not null default 'HDFC UPI ••4821',
  amount numeric(12, 2) not null check (amount > 0),
  type text not null check (type in ('income', 'expense')),
  status text not null default 'cleared' check (status in ('cleared', 'pending')),
  source text not null default 'manual' check (source in ('demo', 'plaid', 'csv', 'manual')),
  created_at timestamptz not null default now()
);

create index if not exists transactions_user_date_idx
  on public.transactions (user_id, date desc);

create index if not exists transactions_user_category_idx
  on public.transactions (user_id, category);

-- 2. Monthly category budgets table
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (
    category in (
      'housing',
      'food',
      'transport',
      'shopping',
      'utilities',
      'health',
      'entertainment'
    )
  ),
  monthly_limit numeric(12, 2) not null check (monthly_limit >= 0),
  updated_at timestamptz not null default now(),
  unique (user_id, category)
);

-- 3. Row-Level Security (RLS) — isolate every user's financial records
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

drop policy if exists "Users read own transactions" on public.transactions;
create policy "Users read own transactions"
  on public.transactions for select
  using (auth.uid() = user_id);

drop policy if exists "Users insert own transactions" on public.transactions;
create policy "Users insert own transactions"
  on public.transactions for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users update own transactions" on public.transactions;
create policy "Users update own transactions"
  on public.transactions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own transactions" on public.transactions;
create policy "Users delete own transactions"
  on public.transactions for delete
  using (auth.uid() = user_id);

drop policy if exists "Users read own budgets" on public.budgets;
create policy "Users read own budgets"
  on public.budgets for select
  using (auth.uid() = user_id);

drop policy if exists "Users insert own budgets" on public.budgets;
create policy "Users insert own budgets"
  on public.budgets for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users update own budgets" on public.budgets;
create policy "Users update own budgets"
  on public.budgets for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own budgets" on public.budgets;
create policy "Users delete own budgets"
  on public.budgets for delete
  using (auth.uid() = user_id);

