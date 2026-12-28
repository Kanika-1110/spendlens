"use client";

import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Cloud,
  Database,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  PiggyBank,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AddTransactionModal } from "@/components/add-transaction-modal";
import { AuthModal } from "@/components/auth-modal";
import { DateFilterPicker } from "@/components/date-filter-picker";
import { useFinance } from "@/components/finance-provider";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/budgets", label: "Budgets", icon: PiggyBank },
] as const;

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "Financial Overview",
    subtitle: "Built for Indian students, hostelites & interns — track UPI, mess, rent & stipend in INR.",
  },
  "/transactions": {
    title: "Transactions",
    subtitle: "Search, filter, export, and manage income and expenses.",
  },
  "/budgets": {
    title: "Budgets",
    subtitle: "Set monthly category limits and monitor real-time utilization.",
  },
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    openAddModal,
    openAuthModal,
    loadDemoData,
    user,
    dataMode,
    supabaseConfigured,
    isSyncing,
    signOut,
    notice,
    clearNotice,
  } = useFinance();
  const header = PAGE_TITLES[pathname] ?? PAGE_TITLES["/"];

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1480px] flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line/80 bg-canvas/70 px-5 py-7 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <Link href="/" className="flex items-center gap-3 px-1">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent font-display text-lg font-bold text-white shadow-[0_8px_24px_rgba(94,128,255,0.35)]">
            ₹
          </span>
          <div>
            <p className="font-display text-base font-bold tracking-tight text-ink">
              FinPulse
            </p>
            <p className="text-xs text-muted">Students · Hostel · Interns</p>
          </div>
        </Link>

        <nav aria-label="Main navigation" className="mt-10 flex flex-1 flex-col gap-1.5">
          <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-muted/80 uppercase">
            Workspace
          </p>
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${isActive
                  ? "bg-accent/15 text-[#cbd5ff] ring-1 ring-accent/30"
                  : "text-muted hover:bg-panel-elevated hover:text-ink"
                  }`}
              >
                <Icon className={`h-[18px] w-[18px] ${isActive ? "text-accent" : ""}`} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="rounded-xl border border-line/90 bg-panel/80 p-3.5">
          {dataMode === "supabase" && user ? (
            <>
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-ink">
                <span className="flex items-center gap-2">
                  {isSyncing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                  ) : (
                    <Cloud className="h-3.5 w-3.5 text-positive" />
                  )}
                  Cloud Synced
                </span>
                <span className="h-2 w-2 rounded-full bg-positive" />
              </div>
              <p className="mt-1.5 truncate text-[11px] text-muted" title={user.email ?? ""}>
                {user.email}
              </p>
              <button
                type="button"
                onClick={() => void signOut()}
                className="mt-3 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-panel-elevated text-[11px] font-semibold text-muted transition-colors hover:border-rose-500/40 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                <Sparkles className="h-3.5 w-3.5 text-positive" />
                Demo Mode Active
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                {supabaseConfigured
                  ? "Sign in to save transactions in Supabase PostgreSQL."
                  : "Connect Supabase to persist transactions across reloads."}
              </p>
              <button
                type="button"
                onClick={openAuthModal}
                className="mt-3 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-accent/15 text-[11px] font-semibold text-[#cbd5ff] ring-1 ring-accent/35 transition-colors hover:bg-accent/25"
              >
                <LogIn className="h-3.5 w-3.5" />
                {supabaseConfigured ? "Sign In / Sync" : "Connect Supabase"}
              </button>
            </>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col pb-24 lg:pb-8">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-line/70 bg-canvas/85 px-4 py-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent font-display text-base font-bold text-white lg:hidden"
              aria-label="FinPulse home"
            >
              ₹
            </Link>
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
                {header.title}
              </h1>
              <p className="hidden text-xs text-muted sm:block sm:text-sm">
                {header.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <DateFilterPicker />

            <button
              type="button"
              onClick={loadDemoData}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-panel px-3 text-xs font-semibold text-ink transition-colors hover:border-positive/60 hover:bg-positive/10 hover:text-positive sm:px-3.5 sm:text-sm"
            >
              <Database className="h-4 w-4 text-positive" />
              <span className="hidden md:inline">Load Demo Data</span>
              <span className="md:hidden">Demo</span>
            </button>

            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-3.5 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(94,128,255,0.28)] transition-all hover:bg-[#7090ff] active:scale-[0.98] sm:px-4 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add Transaction</span>
              <span className="sm:hidden">Add</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pt-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-30 flex items-center justify-around border-t border-line bg-canvas/95 px-2 py-2.5 backdrop-blur-lg lg:hidden"
      >
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex min-w-[84px] flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium transition-colors ${isActive ? "bg-accent/15 text-[#cbd5ff]" : "text-muted hover:text-ink"
                }`}
            >
              <Icon className={`h-[18px] w-[18px] ${isActive ? "text-accent" : ""}`} />
              {label}
            </Link>
          );
        })}
      </nav>

      <AddTransactionModal />
      <AuthModal />

      {notice ? (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-4 bottom-24 z-40 flex max-w-sm items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl backdrop-blur-md lg:bottom-6 ${notice.kind === "success"
            ? "border-positive/40 bg-[#10221c]/95 text-positive"
            : "border-rose-500/40 bg-[#26141a]/95 text-rose-300"
            }`}
        >
          {notice.kind === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={clearNotice}
            aria-label="Dismiss notification"
            className="ml-1 rounded p-0.5 opacity-75 transition-opacity hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

