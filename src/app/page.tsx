import { BudgetSnapshot } from "@/components/budget-snapshot";
import { CashflowBarChart } from "@/components/cashflow-bar-chart";
import { CategoryDonutChart } from "@/components/category-donut-chart";
import { RecentTransactions } from "@/components/recent-transactions";
import { SummaryCards } from "@/components/summary-cards";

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

      {/* Secondary Activity & Budget Grid */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <RecentTransactions />
        </div>
        <div className="xl:col-span-5">
          <BudgetSnapshot />
        </div>
      </section>
    </div>
  );
}

