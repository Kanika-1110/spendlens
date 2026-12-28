"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useFinance } from "@/components/finance-provider";
import { CATEGORIES, MOCK_ACCOUNTS } from "@/lib/mock-data";
import type { CategoryId, TransactionType } from "@/lib/types";

export function AddTransactionModal() {
  const { isAddModalOpen, closeAddModal, addTransaction, selectedMonth, selectedDate } = useFinance();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [type, setType] = useState<TransactionType>("expense");
  const [merchant, setMerchant] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<CategoryId>("food");
  const [account, setAccount] = useState("HDFC UPI ••4821");
  const [date, setDate] = useState(`${selectedMonth}-15`);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isAddModalOpen && !dialog.open) {
      setDate(selectedDate ?? `${selectedMonth}-15`);
      setError("");
      dialog.showModal();
    } else if (!isAddModalOpen && dialog.open) {
      dialog.close();
    }
  }, [isAddModalOpen, selectedMonth, selectedDate]);

  const categoryOptions = Object.values(CATEGORIES).filter((item) => item.kind === type);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const first = Object.values(CATEGORIES).find((item) => item.kind === nextType);
    if (first) setCategory(first.id);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const numericAmount = Number(amount);
    if (!merchant.trim()) {
      setError("Please enter a transaction title.");
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Please enter an amount greater than ₹0.");
      return;
    }

    addTransaction({
      merchant: merchant.trim(),
      description: description.trim() || CATEGORIES[category].label,
      amount: Math.round(numericAmount),
      category,
      account,
      date,
      type,
      status: "cleared",
    });

    setMerchant("");
    setDescription("");
    setAmount("");
    setError("");
    closeAddModal();
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={closeAddModal}
      onClick={(e) => {
        if (e.target === dialogRef.current) closeAddModal();
      }}
      className="surface-card m-auto w-[calc(100%-2rem)] max-w-md p-0 text-ink"
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <div>
          <h2 className="font-display text-lg font-bold text-ink">Add Transaction</h2>
          <p className="text-xs text-muted">Updates all charts and budgets instantly.</p>
        </div>
        <button
          type="button"
          onClick={closeAddModal}
          aria-label="Close modal"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-panel-elevated hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <label className="block space-y-1.5 text-xs font-medium text-muted">
          Title
          <input
            type="text"
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            placeholder={type === "expense" ? "e.g. Hostel Mess, Chai Tapri, Metro" : "e.g. Internship Stipend, Allowance"}
            className="h-10 w-full rounded-xl border border-line bg-canvas/70 px-3 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
            autoFocus
          />
        </label>

        <fieldset className="space-y-1.5">
          <legend className="text-xs font-medium text-muted">Type</legend>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-canvas/80 p-1">
            {(["expense", "income"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => handleTypeChange(option)}
                className={`rounded-lg py-2 text-xs font-semibold capitalize transition-colors ${type === option
                    ? option === "expense"
                      ? "bg-panel-elevated text-ink ring-1 ring-line"
                      : "bg-positive/20 text-positive ring-1 ring-positive/40"
                    : "text-muted hover:text-ink"
                  }`}
              >
                {option}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs font-medium text-muted">
            Amount (₹)
            <input
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="1500"
              className="h-10 w-full rounded-xl border border-line bg-canvas/70 px-3 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 text-xs font-medium text-muted">
            Date
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-10 w-full rounded-xl border border-line bg-canvas/70 px-3 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs font-medium text-muted">
            Category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryId)}
              className="h-10 w-full rounded-xl border border-line bg-canvas/70 px-3 text-sm text-ink focus:border-accent focus:outline-none"
            >
              {categoryOptions.map((item) => (
                <option key={item.id} value={item.id} className="bg-panel text-ink">
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs font-medium text-muted">
            Account
            <select
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              className="h-10 w-full rounded-xl border border-line bg-canvas/70 px-3 text-sm text-ink focus:border-accent focus:outline-none"
            >
              {MOCK_ACCOUNTS.map((acc) => {
                const suffix =
                  acc.type === "checking"
                    ? "UPI"
                    : acc.type === "credit"
                      ? "Ace"
                      : "Savings";
                const label = `${acc.institution.split(" ")[0]} ${suffix} ••${acc.mask}`;
                return (
                  <option key={acc.id} value={label} className="bg-panel text-ink">
                    {label}
                  </option>
                );
              })}
            </select>
          </label>
        </div>

        <label className="block space-y-1.5 text-xs font-medium text-muted">
          Note (optional)
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description"
            className="h-10 w-full rounded-xl border border-line bg-canvas/70 px-3 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
          />
        </label>

        {error ? <p className="text-xs font-medium text-rose-400">{error}</p> : null}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={closeAddModal}
            className="h-10 rounded-xl border border-line px-4 text-xs font-semibold text-muted transition-colors hover:bg-panel-elevated hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-10 rounded-xl bg-accent px-5 text-xs font-semibold text-white transition-colors hover:bg-[#7090ff]"
          >
            Add Transaction
          </button>
        </div>
      </form>
    </dialog>
  );
}

