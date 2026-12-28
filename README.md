# Personal Finance Dashboard (FinPulse)

A responsive, dark-mode **Personal Finance Dashboard** built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Lucide Icons**, and **Recharts**—backed by a production-ready **PostgreSQL (Drizzle ORM)** schema and **Plaid API (Sandbox)** route handlers.

Runs out of the box in **Demo Mode** tailored for **Indian college students, hostel students, and interns** with realistic **INR (₹)** mock data across 6 months (Jul–Dec 2026) — covering Hostel/PG Rent, Mess bills, Laundry/Dhobi, Canteen, Swiggy, Blinkit, Metro/Rapido, IRCTC, Jio Recharge, Xerox, Internship Stipend, Parents' Allowance, and Hackathon prizes. No API keys or database required to explore locally.

---

## Features

### Overview (`/`)
- **4 KPI summary cards (INR ₹)** — Total Balance, Monthly Income, Monthly Expenses, and Savings Rate with month-over-month deltas
- **Income vs Expenses Bar Chart (Recharts)** — 6-month grouped bar comparison with custom dark tooltip showing net savings
- **Category Breakdown Donut Chart (Recharts)** — Interactive donut chart with centered total spent, percentage share, and color-coded legend
- **Transactions Table below charts** — Search by title/note/category, filter by category/type/range, sort by date (`Newest` / `Oldest`), **Import CSV** (via PapaParse with `Date`, `Description`, `Amount` columns), **Export CSV**, and delete rows
- **Budget Snapshot** — Quick overview of top category utilization
- **Any Month / Specific Date calendar picker, Load Demo Data & Add Transaction modal** — Pick any month/year or any exact date from the interactive calendar popover (with dot indicators on dates that have transactions), load 25 realistic Indian student/hostelite/intern demo transactions in one click, or add custom entries; all KPI cards, charts, budgets, and table rows update dynamically

### Transactions (`/transactions`)
- Search by merchant, note, or category
- Filter by date scope (selected month / all 6 months), type (`Income` / `Expense`), and category
- Live filtered summary totals (matching income, expenses, and net cashflow in ₹)
- One-click **Export CSV** download and transaction deletion

### Budgets (`/budgets`)
- Overall monthly budget summary & utilization progress bar
- Per-category budget cards with remaining / over-budget indicators
- Inline editing of monthly category limits reflected live across the app

### Backend & Security Foundation
- **Drizzle ORM PostgreSQL schema** (`src/db/schema.ts`) for `users`, `plaid_items`, `accounts`, `transactions`, `budgets`, and `category_rules` with proper indexes and idempotent unique constraints
- **AES-256-GCM encryption helper** (`src/lib/crypto.ts`) to encrypt Plaid `access_token`s at rest before saving to PostgreSQL
- **Plaid API routes**:
  - `GET /api/health` — reports active mode (`demo` vs `live`) and integration status
  - `POST /api/plaid/create-link-token` — creates a Plaid Link token (returns `503` setup message in Demo Mode)
  - `POST /api/plaid/exchange-token` — validates with Zod, exchanges `public_token`, encrypts & persists `access_token`
  - `POST /api/plaid/sync` — incremental cursor-based `/transactions/sync` handler

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | Next.js (App Router) + React + TypeScript |
| **Styling & UI** | Tailwind CSS + Lucide React |
| **Charts** | Recharts |
| **Database & Auth** | Supabase PostgreSQL (`@supabase/supabase-js`, `@supabase/ssr`) with RLS + Drizzle schema |
| **Bank Integration** | Plaid API (`plaid`, `react-plaid-link`) in Sandbox mode |
| **Validation & Security** | Zod + Node.js `crypto` (AES-256-GCM) |
| **CSV Utility** | PapaParse + native CSV export |

---

## Getting Started

### Prerequisites
- **Node.js** v20+ LTS and `npm`

### Run locally (Demo Mode — no keys needed)

```bash
git clone https://github.com/Kanika-1110/personal-finance-dashboard.git
cd personal-finance-dashboard
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Optional: Connect Supabase PostgreSQL & Auth (Persist Across Reloads)

When no user is logged in (or when Supabase keys aren't set), the app automatically runs in **Demo Mode**. To persist transactions and budgets in PostgreSQL:

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query** and run [`supabase/schema.sql`](supabase/schema.sql) — this creates the `transactions` and `budgets` tables with indexes and **Row-Level Security (RLS)** policies so every user only accesses their own data.
3. Copy `.env.example` to `.env.local` and fill in your Supabase keys (**Settings → API**):
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
4. Restart `npm run dev`, click **Sign In / Sync** in the sidebar, and create an account. Every transaction, CSV import, Demo Data load, and budget edit now persists across page reloads.

### Optional: Connect Direct PostgreSQL (Neon) & Plaid Sandbox

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Fill in:
   - `DATABASE_URL` — from [Neon](https://neon.tech) or [Supabase](https://supabase.com)
   - `PLAID_CLIENT_ID` & `PLAID_SECRET` — free Sandbox keys from [Plaid Dashboard](https://dashboard.plaid.com/signup)
   - `ENCRYPTION_KEY` — 32-byte hex key (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
   - `AUTH_SECRET` — random secret (`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`)
3. Push the Drizzle schema:
   ```bash
   npm run db:push
   ```

> **Note:** Never commit `.env.local` or real API secrets.

---

## Project Structure

```text
personal-finance-dashboard/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── health/route.ts
│   │   │   └── plaid/                  # Link token, token exchange & sync routes
│   │   ├── budgets/page.tsx            # Budgets management view
│   │   ├── transactions/page.tsx       # Searchable/filterable transactions view
│   │   ├── globals.css                 # Dark-mode theme tokens & Tailwind v4 config
│   │   ├── layout.tsx                  # Root layout with fonts & FinanceProvider
│   │   └── page.tsx                    # Overview dashboard
│   ├── components/                     # AppShell, SummaryCards, Recharts widgets, modal
│   ├── db/                             # Drizzle schema & Neon HTTP client
│   └── lib/                            # INR formatting, analytics, crypto, mock data
├── prototype/                          # Original static HTML/CSS/JS prototype backup
├── drizzle.config.ts
├── next.config.ts
├── postcss.config.mjs
├── tsconfig.json
├── .env.example
├── LICENSE
└── README.md
```

---

## Roadmap

- [x] Responsive dark-mode dashboard prototype (backed up in `prototype/`)
- [x] Next.js (App Router) + TypeScript + Tailwind CSS + Lucide + Recharts UI
- [x] Sidebar navigation (Overview, Transactions, Budgets) & mobile bottom nav
- [x] 4 INR (₹) KPI summary cards, Category Donut Chart & Income-vs-Expense Bar Chart
- [x] Interactive month switcher, live Add Entry modal, CSV export & editable budgets
- [x] PapaParse CSV import (`Date`, `Description`, `Amount`) with keyword auto-categorization
- [x] One-click **Load Demo Data** (25 Indian student/professional transactions)
- [x] Supabase PostgreSQL schema (`supabase/schema.sql`) with Row-Level Security
- [x] Supabase Auth & live persistence for transactions, CSV imports, and budgets (with automatic Demo Mode fallback when logged out)
- [x] Drizzle PostgreSQL schema, AES-256-GCM encryption & Plaid Sandbox API routes
- [ ] Add live Supabase keys & deploy to Vercel
- [ ] Persist Plaid `/transactions/sync` added/modified/removed rows & add webhook verification
- [ ] Add rule-based merchant auto-categorization editor
- [ ] Add Vitest unit tests

---

## License

This project is licensed under the MIT License.
