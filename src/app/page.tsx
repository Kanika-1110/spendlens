import { BudgetSnapshot } from "@/components/budget-snapshot";
import { CashflowBarChart } from "@/components/cashflow-bar-chart";
import { CategoryDonutChart } from "@/components/category-donut-chart";
import { SummaryCards } from "@/components/summary-cards";
import { TransactionsTable } from "@/components/transactions-table";

export default function OverviewPage() {
  return (
    <div className="space-y-6">
      {/* Top 4 KPI Summary Cards (INR ₹) */}
      <SummaryCards />

      {/* Main Charts Grid */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <CashflowBarChart />
        </div>
        <div className="xl:col-span-5">
          <CategoryDonutChart />
        </div>
      </section>

      {/* Transactions Table below charts */}
      <TransactionsTable
        title="Transactions"
        subtitle="Search, filter by category, and sort by date"
        defaultScope="month"
        showViewAllLink
        compact
      />

      {/* Budget Overview */}
      <BudgetSnapshot />
    </div>
  );
}
