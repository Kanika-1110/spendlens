# Personal Finance Dashboard

A dark-mode personal finance dashboard for tracking account balances, categorizing monthly spending, reviewing recent transactions, and monitoring category budgets.

> **Current status:** Interactive UI prototype (`index.html`, `styles.css`, `script.js`) built with mock data.  
> **Planned upgrade:** Full-stack **Next.js + Plaid API (Sandbox) + PostgreSQL** application with persistent accounts, incremental transaction syncing, custom categorization rules, and live SQL-backed analytics.

---

## Preview & Current Features

The current repository includes a responsive static dashboard layout featuring:

- **Sidebar navigation** — Overview, Transactions, Analytics, Cards, and Settings views
- **Balance overview card** — Current balance, month-over-month indicator, and SVG trend chart
- **Monthly spending breakdown** — Limit progress bar, conic-gradient category donut chart, and legend (Housing, Food, Transport, Other)
- **Recent transactions list** — Categorized income and expense rows with icons and timestamps
- **Budget overview** — Per-category spending caps with visual progress bars
- **Responsive design** — Adapts from desktop (`1440px`) down to tablet and mobile (`320px+`)

---

## Planned Full-Stack Architecture

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Framework** | Next.js (App Router) + TypeScript | Full-stack React, Server Components, API routes & webhooks |
| **Bank Integration** | Plaid API (`plaid`, `react-plaid-link`) | Sandbox bank linking & `/transactions/sync` cursor updates |
| **Database** | PostgreSQL (Neon / Supabase) | Users, institutions, accounts, transactions, categories, budgets |
| **ORM** | Drizzle ORM | Type-safe schema, migrations, and SQL aggregation queries |
| **Validation & Security** | Zod + Node `crypto` (AES-256-GCM) | Runtime request validation & encrypted Plaid access tokens at rest |
| **UI & Data Viz** | Tailwind CSS, shadcn/ui, Recharts, TanStack Table | Interactive charts and filterable/sortable transaction tables |
| **Fallback Import** | PapaParse | CSV bank statement upload without requiring bank linking |
| **Testing** | Vitest | Unit tests for sync idempotency, transfer handling, and rules |
| **Deployment** | Vercel + Neon/Supabase | Live portfolio deployment |

---

## Getting Started (Current Prototype)

No build step is required to preview the current UI:

1. Clone the repository:
   ```bash
   git clone https://github.com/Kanika-1110/personal-finance-dashboard.git
   cd personal-finance-dashboard
   ```
2. Open `index.html` directly in your browser (or serve it with VS Code **Live Server**).

### Prerequisites for Upcoming Full-Stack Version

- **Node.js** v20+ LTS (`npm`)
- **PostgreSQL** database URL (free tier via [Neon](https://neon.tech) or [Supabase](https://supabase.com))
- **Plaid Developer Account** (free Sandbox keys via [Plaid Dashboard](https://dashboard.plaid.com/signup))

Copy `.env.example` to `.env.local` once the Next.js app is initialized and fill in your credentials. **Never commit `.env.local` or real API secrets.**

---

## Project Structure

```text
personal-finance-dashboard/
├── index.html      # Dashboard markup and layout structure
├── styles.css      # Dark theme variables, grid layout, and responsive styles
├── script.js       # Navigation state and button interaction micro-animations
├── .env.example    # Environment variable placeholders for the full-stack build
├── .gitignore      # Excludes local secrets, dependencies, and build artifacts
└── README.md
```

---

## Roadmap

- [x] Dark-mode responsive dashboard UI prototype
- [x] Balance trend, category donut, recent transactions, and budget widgets
- [ ] Migrate prototype UI to **Next.js (App Router) + TypeScript + Tailwind CSS**
- [ ] Set up **PostgreSQL** schema & migrations (**Drizzle ORM**)
- [ ] Add authentication & one-click read-only **Demo Mode**
- [ ] Integrate **Plaid Sandbox Link** + encrypted `access_token` storage
- [ ] Implement `/transactions/sync` cursor updates & webhook handler
- [ ] Add manual/rule-based categorization and internal transfer deduplication
- [ ] Add CSV statement import fallback (`PapaParse`)
- [ ] Replace static charts with dynamic SQL-backed **Recharts** visualizations
- [ ] Add **Vitest** unit tests and deploy to **Vercel**

---

## Security Notes (Planned)

- Plaid `access_token`s will be encrypted server-side (AES-256-GCM) before storage and never sent to the browser.
- All environment secrets live exclusively in `.env.local` (gitignored).
- Demo mode uses seeded sample data with no real financial credentials required.

---

## License

This project is open for learning and portfolio use. Feel free to add an MIT license file if you plan to accept contributions.
