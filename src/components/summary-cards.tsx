"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useFinance } from "@/components/finance-provider";
import { formatINR, formatPercent, formatShortDate } from "@/lib/format";

export function SummaryCards() {
  const { summary, selectedDate } = useFinance();
  const periodLabel = selectedDate ? formatShortDate(selectedDate) : "Monthly";
  const comparisonSuffix = selectedDate ? "vs prev day" : "vs last month";

  const cards = [
    {
      label: "Total Balance",
      value: formatINR(summary.balance),
      delta: summary.balanceDelta,
      suffix: comparisonSuffix,
      positiveIsGood: true,
      icon: Wallet,
      iconColor: "text-accent bg-accent/15",
      deltaUnit: "%",
    },
    {
      label: `${periodLabel} Income`,
      value: formatINR(summary.income),
      delta: summary.incomeDelta,
      suffix: comparisonSuffix,
      positiveIsGood: true,
      icon: TrendingUp,
      iconColor: "text-positive bg-positive/15",
      deltaUnit: "%",
    },
    {
      label: `${periodLabel} Expenses`,
      value: formatINR(summary.expenses),
      delta: summary.expensesDelta,
      suffix: comparisonSuffix,
      positiveIsGood: false,
      icon: TrendingDown,
      iconColor: "text-warning bg-warning/15",
      deltaUnit: "%",
    },
    {
      label: "Savings Rate",
      value: formatPercent(summary.savingsRate),
      delta: summary.savingsRateDelta,
      suffix: `pts ${comparisonSuffix}`,
      positiveIsGood: true,
      icon: PiggyBank,
      iconColor: "text-violet bg-violet/15",
      deltaUnit: "",
    },
  ];

  return (
    <section
      aria-label="Financial summary"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        const isUp = card.delta >= 0;
        const isGood = card.positiveIsGood ? isUp : !isUp;
        const DeltaIcon = isUp ? ArrowUpRight : ArrowDownRight;

        return (
          <article
            key={card.label}
            className="surface-card flex flex-col justify-between p-5 transition-colors hover:border-line/90 hover:bg-panel-elevated"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted sm:text-sm">{card.label}</p>
              <span
                className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${card.iconColor}`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
            </div>

            <div className="mt-4">
              <p className="font-display text-2xl font-bold tracking-tight text-ink tabular-nums sm:text-[26px]">
                {card.value}
              </p>
              <div className="mt-2.5 flex items-center gap-2 text-xs">
                <span
                  className={`inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 font-semibold tabular-nums ${
                    isGood
                      ? "bg-positive/12 text-positive"
                      : "bg-rose-500/12 text-rose-400"
                  }`}
                >
                  <DeltaIcon className="h-3.5 w-3.5" />
                  {isUp ? "+" : ""}
                  {card.delta.toFixed(1)}
                  {card.deltaUnit}
                </span>
                <span className="truncate text-muted">{card.suffix}</span>
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}

