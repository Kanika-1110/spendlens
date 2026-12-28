"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useFinance } from "@/components/finance-provider";
import { formatINR } from "@/lib/format";

interface TooltipPayloadItem {
  name: string;
  value: number;
  color: string;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  const income = payload.find((p) => p.name === "Income")?.value ?? 0;
  const expenses = payload.find((p) => p.name === "Expenses")?.value ?? 0;
  const net = income - expenses;

  return (
    <div className="min-w-[180px] rounded-xl border border-line bg-[#111624]/95 p-3 shadow-2xl backdrop-blur-md">
      <p className="mb-2 text-xs font-semibold text-ink">{label} 2026</p>
      <div className="space-y-1.5 text-xs">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-muted">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-ink tabular-nums">
              {formatINR(entry.value)}
            </span>
          </div>
        ))}
        <div className="mt-2 flex items-center justify-between gap-4 border-t border-line/80 pt-1.5">
          <span className="text-muted">Net saved</span>
          <span
            className={`font-semibold tabular-nums ${
              net >= 0 ? "text-positive" : "text-rose-400"
            }`}
          >
            {net >= 0 ? "+" : ""}
            {formatINR(net)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function CashflowBarChart() {
  const { monthlyCashflow } = useFinance();

  return (
    <article className="surface-card flex h-full flex-col p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-ink">
            Income vs Expenses
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            6-month cashflow comparison (INR ₹)
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-accent" />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-positive" />
            Expenses
          </span>
        </div>
      </div>

      <div className="mt-5 h-[290px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={monthlyCashflow}
            margin={{ top: 8, right: 6, left: -8, bottom: 0 }}
            barGap={6}
          >
            <CartesianGrid
              stroke="#272e40"
              strokeDasharray="4 6"
              vertical={false}
            />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#929aaa", fontSize: 12 }}
              dy={8}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#7d8699", fontSize: 11 }}
              tickFormatter={(value: number) =>
                value === 0 ? "₹0" : `₹${Math.round(value / 1000)}k`
              }
            />
            <Tooltip
              cursor={{ fill: "rgba(94, 128, 255, 0.08)", radius: 8 }}
              content={<CustomTooltip />}
            />
            <Bar
              dataKey="income"
              name="Income"
              fill="#5e80ff"
              radius={[6, 6, 0, 0]}
              maxBarSize={28}
            />
            <Bar
              dataKey="expenses"
              name="Expenses"
              fill="#56c28c"
              radius={[6, 6, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}

