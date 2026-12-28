import { TransactionsTable } from "@/components/transactions-table";

export default function TransactionsPage() {
  return (
    <TransactionsTable
      title="All Transactions"
      subtitle="Search, filter by category or type, sort by date, and export CSV"
      defaultScope="month"
      showSummaryStrip
    />
  );
}
