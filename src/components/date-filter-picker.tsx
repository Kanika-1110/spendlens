"use client";

import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFinance } from "@/components/finance-provider";
import { ACTIVE_MONTH } from "@/lib/mock-data";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

function formatMonthDisplay(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(year, (month ?? 1) - 1, 1);
  return new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" }).format(date);
}

function formatDateDisplay(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(year, (month ?? 1) - 1, day ?? 1);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function DateFilterPicker() {
  const { transactions, selectedMonth, selectedDate, setSelectedMonth, setSelectedDate } =
    useFinance();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"month" | "date">(selectedDate ? "date" : "month");
  const [viewYear, setViewYear] = useState(() => Number(selectedMonth.slice(0, 4)) || 2026);
  const [viewMonthIndex, setViewMonthIndex] = useState(
    () => (Number(selectedMonth.slice(5, 7)) || 12) - 1,
  );
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync popover view whenever selectedMonth/Date changes externally (e.g. Demo Data or Add Entry)
  useEffect(() => {
    const [y, m] = selectedMonth.split("-").map(Number);
    if (y && m) {
      setViewYear(y);
      setViewMonthIndex(m - 1);
    }
  }, [selectedMonth]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const monthsWithData = useMemo(
    () => new Set(transactions.map((tx) => tx.date.slice(0, 7))),
    [transactions],
  );

  const datesWithData = useMemo(
    () => new Set(transactions.map((tx) => tx.date)),
    [transactions],
  );

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonthIndex, 1).getDay();
    const totalDays = new Date(viewYear, viewMonthIndex + 1, 0).getDate();
    const cells: Array<{ day: number; iso: string } | null> = [];

    for (let i = 0; i < firstDay; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= totalDays; day += 1) {
      cells.push({
        day,
        iso: `${viewYear}-${pad2(viewMonthIndex + 1)}-${pad2(day)}`,
      });
    }
    return cells;
  }, [viewYear, viewMonthIndex]);

  const shiftCalendarMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonthIndex + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonthIndex(next.getMonth());
  };

  const handleSelectMonth = (monthIndex: number) => {
    const key = `${viewYear}-${pad2(monthIndex + 1)}`;
    setSelectedMonth(key);
    setOpen(false);
  };

  const handleSelectDate = (iso: string) => {
    setSelectedDate(iso);
    setOpen(false);
  };

  const triggerLabel = selectedDate
    ? formatDateDisplay(selectedDate)
    : formatMonthDisplay(selectedMonth);

  return (
    <div ref={containerRef} className="relative flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => {
          setTab(selectedDate ? "date" : "month");
          setOpen((prev) => !prev);
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-panel px-3 text-xs font-medium text-ink transition-colors hover:border-accent/60 focus:border-accent focus:outline-none sm:text-sm"
      >
        <Calendar className="h-4 w-4 text-accent" />
        <span className="tabular-nums">{triggerLabel}</span>
      </button>

      {selectedDate ? (
        <button
          type="button"
          onClick={() => setSelectedDate(null)}
          title="Clear specific date and show full month"
          aria-label="Clear specific date filter"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-panel text-muted transition-colors hover:border-accent/60 hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}

      {open ? (
        <div
          role="dialog"
          aria-label="Select month or date"
          className="absolute top-12 right-0 z-50 w-[292px] rounded-2xl border border-line bg-[#141926] p-3.5 shadow-[0_24px_60px_rgba(3,7,18,0.6)] backdrop-blur-xl"
        >
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-canvas/90 p-1">
            {(["month", "date"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTab(mode)}
                className={`rounded-lg py-1.5 text-xs font-semibold capitalize transition-colors ${
                  tab === mode
                    ? "bg-accent/20 text-[#cbd5ff] ring-1 ring-accent/35"
                    : "text-muted hover:text-ink"
                }`}
              >
                {mode === "month" ? "Any Month" : "Specific Date"}
              </button>
            ))}
          </div>

          {tab === "month" ? (
            <div className="mt-3">
              {/* Year Switcher */}
              <div className="flex items-center justify-between px-1">
                <button
                  type="button"
                  onClick={() => setViewYear((y) => y - 1)}
                  aria-label="Previous year"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-panel-elevated hover:text-ink"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-display text-sm font-bold text-ink tabular-nums">
                  {viewYear}
                </span>
                <button
                  type="button"
                  onClick={() => setViewYear((y) => y + 1)}
                  aria-label="Next year"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-panel-elevated hover:text-ink"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* 12-Month Grid */}
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {MONTHS.map((label, idx) => {
                  const key = `${viewYear}-${pad2(idx + 1)}`;
                  const isActive = !selectedDate && selectedMonth === key;
                  const hasData = monthsWithData.has(key);

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectMonth(idx)}
                      className={`relative flex h-9 flex-col items-center justify-center rounded-xl text-xs font-medium transition-colors ${
                        isActive
                          ? "bg-accent text-white shadow-[0_4px_12px_rgba(94,128,255,0.35)]"
                          : hasData
                            ? "bg-panel-elevated/80 text-ink hover:bg-accent/20"
                            : "text-muted hover:bg-panel-elevated hover:text-ink"
                      }`}
                    >
                      {label}
                      {hasData && !isActive ? (
                        <span className="absolute bottom-1 h-1 w-1 rounded-full bg-positive" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-3">
              {/* Month/Year Switcher */}
              <div className="flex items-center justify-between px-1">
                <button
                  type="button"
                  onClick={() => shiftCalendarMonth(-1)}
                  aria-label="Previous month"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-panel-elevated hover:text-ink"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-display text-sm font-bold text-ink">
                  {MONTHS[viewMonthIndex]} {viewYear}
                </span>
                <button
                  type="button"
                  onClick={() => shiftCalendarMonth(1)}
                  aria-label="Next month"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-panel-elevated hover:text-ink"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Weekday Headers */}
              <div className="mt-3 grid grid-cols-7 text-center text-[10px] font-semibold tracking-wider text-muted uppercase">
                {WEEKDAYS.map((day) => (
                  <span key={day} className="py-1">
                    {day}
                  </span>
                ))}
              </div>

              {/* Calendar Days Grid */}
              <div className="grid grid-cols-7 gap-0.5">
                {calendarDays.map((cell, index) => {
                  if (!cell) {
                    return <span key={`empty-${index}`} className="h-8" />;
                  }
                  const isActive = selectedDate === cell.iso;
                  const hasData = datesWithData.has(cell.iso);

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => handleSelectDate(cell.iso)}
                      className={`relative flex h-8 flex-col items-center justify-center rounded-lg text-xs tabular-nums transition-colors ${
                        isActive
                          ? "bg-accent font-semibold text-white shadow-[0_4px_12px_rgba(94,128,255,0.35)]"
                          : hasData
                            ? "font-semibold text-ink hover:bg-accent/20"
                            : "text-muted hover:bg-panel-elevated hover:text-ink"
                      }`}
                    >
                      {cell.day}
                      {hasData && !isActive ? (
                        <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-positive" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer Quick Actions */}
          <div className="mt-3 flex items-center justify-between border-t border-line/80 pt-2.5 text-[11px]">
            <button
              type="button"
              onClick={() => {
                setSelectedMonth(ACTIVE_MONTH);
                setOpen(false);
              }}
              className="font-medium text-accent transition-colors hover:text-[#8ea5ff]"
            >
              Jump to Dec 2026
            </button>
            {selectedDate ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(null);
                  setOpen(false);
                }}
                className="font-medium text-muted transition-colors hover:text-ink"
              >
                Full month
              </button>
            ) : (
              <span className="text-muted">● has entries</span>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

