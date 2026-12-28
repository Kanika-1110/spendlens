"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useFinance } from "@/components/finance-provider";
import { formatINR, formatShortDate } from "@/lib/format";

interface PieTooltipEntry {
  name: string;
  value: number;
  payload: {
    color: string;
    percentage: number;
  };
}

function CustomDonutTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: PieTooltipEntry[];
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0];

  return (
    <div className="rounded-xl border border-line bg-[#111624]/95 px-3 py-2 text-xs shadow-2xl backdrop-blur-md">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: item.payload.color }}
        />
        <span className="font-semibold text-ink">{item.name}</span>
      </div>
      <p className="mt-1 font-display text-sm font-bold text-ink tabular-nums">
        {formatINR(item.value)}{" "}
        <span className="font-sans text-[11px] font-normal text-muted">
          ({item.payload.percentage.toFixed(1)}%)
        </span>
      </p>
    </div>
  );
}

export function CategoryDonutChart() {
  const { categoryBreakdown, summary, selectedDate } = useFinance();

  return (
    <article className="surface-card flex h-full flex-col p-5 sm:p-6">
      <div>
        <h2 className="font-display text-base font-bold text-ink">
          Spending by Category
        </h2>
        <p className="mt-0.5 text-xs text-muted">
          {selectedDate
            ? `Expenses on ${formatShortDate(selectedDate)}`
            : "Breakdown of monthly expenses"}
        </p>
      </div>

      {categoryBreakdown.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-14 text-sm text-muted">
          {selectedDate
            ? `No expenses recorded on ${formatShortDate(selectedDate)}.`
            : "No expenses recorded for this month."}
        </div>
      ) : (
        <div className="mt-4 flex flex-1 flex-col items-center gap-5 sm:flex-row xl:flex-col 2xl:flex-row">
          <div className="relative h-[210px] w-[210px] shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={64}
                  outerRadius={92}
                  paddingAngle={2.5}
                  stroke="none"
                >
                  {categoryBreakdown.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomDonutTooltip />} />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium text-muted">Total spent</span>
              <span className="mt-0.5 font-display text-lg font-bold text-ink tabular-nums">
                {formatINR(summary.expenses, { compact: true })}
              </span>
            </div>
          </div>

          <ul className="grid w-full flex-1 gap-2.5">
            {categoryBreakdown.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="flex min-w-0 items-center gap-2 text-muted">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="shrink-0 font-semibold text-ink tabular-nums">
                  {formatINR(item.value)}{" "}
                  <span className="font-normal text-muted">
                    ({item.percentage.toFixed(0)}%)
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

