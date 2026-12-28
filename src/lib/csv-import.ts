import Papa from "papaparse";
import type { CategoryId, Transaction, TransactionType } from "./types";

export interface CsvImportResult {
  transactions: Transaction[];
  skipped: number;
  error?: string;
}

const INCOME_KEYWORDS = [
  "salary",
  "stipend",
  "allowance",
  "pocket money",
  "scholarship",
  "hackathon",
  "prize",
  "freelance",
  "payroll",
  "bonus",
  "refund",
  "cashback",
  "dividend",
  "interest",
  "reimbursement",
  "payout",
  "income",
];

const CATEGORY_RULES: Array<{ category: CategoryId; keywords: string[] }> = [
  { category: "salary", keywords: ["salary", "payroll", "stipend", "bonus"] },
  { category: "freelance", keywords: ["allowance", "pocket money", "scholarship", "hackathon", "prize", "freelance", "consulting", "payout", "client", "invoice"] },
  { category: "housing", keywords: ["rent", "pg ", "hostel", "deposit", "brokerage", "flat", "society", "room"] },
  {
    category: "food",
    keywords: [
      "swiggy",
      "zomato",
      "blinkit",
      "zepto",
      "instamart",
      "bigbasket",
      "grocery",
      "groceries",
      "cafe",
      "coffee",
      "chai",
      "tapri",
      "canteen",
      "mess",
      "tiffin",
      "maggi",
      "dinner",
      "lunch",
      "restaurant",
      "dominos",
      "mcdonald",
    ],
  },
  {
    category: "transport",
    keywords: [
      "metro",
      "uber",
      "ola",
      "rapido",
      "auto",
      "cab",
      "petrol",
      "fuel",
      "diesel",
      "irctc",
      "train",
      "bus",
      "flight",
      "indigo",
      "toll",
      "fastag",
    ],
  },
  {
    category: "utilities",
    keywords: [
      "airtel",
      "jio",
      "vi ",
      "recharge",
      "broadband",
      "wifi",
      "wi-fi",
      "fiber",
      "electricity",
      "bescom",
      "power",
      "water",
      "gas",
      "bill",
      "mobile",
      "laundry",
      "dhobi",
      "xerox",
      "print",
    ],
  },
  {
    category: "health",
    keywords: ["pharmacy", "apollo", "medicine", "doctor", "clinic", "hospital", "gym", "cult", "fitness", "health"],
  },
  {
    category: "entertainment",
    keywords: ["netflix", "spotify", "prime", "hotstar", "bookmyshow", "movie", "cinema", "concert", "game", "steam", "youtube", "trip"],
  },
  {
    category: "shopping",
    keywords: ["amazon", "flipkart", "myntra", "ajio", "nykaa", "meesho", "decathlon", "croma", "shopping", "mall", "store", "book", "stationery", "coursera", "udemy"],
  },
];

function inferCategory(description: string, type: TransactionType): CategoryId {
  const lower = ` ${description.toLowerCase()} `;
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      if (type === "income" && rule.category !== "salary" && rule.category !== "freelance") {
        continue;
      }
      if (type === "expense" && (rule.category === "salary" || rule.category === "freelance")) {
        continue;
      }
      return rule.category;
    }
  }
  return type === "income" ? "freelance" : "shopping";
}

function inferType(description: string, rawAmount: number): TransactionType {
  if (rawAmount < 0) return "expense";
  const lower = description.toLowerCase();
  if (INCOME_KEYWORDS.some((kw) => lower.includes(kw))) {
    return "income";
  }
  return "expense";
}

function parseAmount(raw: string): number | null {
  const cleaned = raw
    .replace(/[₹$,\s]/g, "")
    .replace(/INR/gi, "")
    .replace(/^\((.*)\)$/, "-$1");
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) && num !== 0 ? num : null;
}

function normalizeDate(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const [, day, month, year] = dmy;
    const d = day.padStart(2, "0");
    const m = month.padStart(2, "0");
    const numM = Number(m);
    const numD = Number(d);
    if (numM >= 1 && numM <= 12 && numD >= 1 && numD <= 31) {
      return `${year}-${m}-${d}`;
    }
    return null;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getColumnValue(row: Record<string, string>, target: string): string {
  const targetLower = target.toLowerCase();
  for (const [key, value] of Object.entries(row)) {
    if (key.trim().toLowerCase() === targetLower) {
      return String(value ?? "").trim();
    }
  }
  return "";
}

export function parseTransactionsCsv(file: File): Promise<CsvImportResult> {
  return new Promise((resolve) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: "greedy",
      complete: (results) => {
        const fields = (results.meta.fields ?? []).map((f) => f.trim().toLowerCase());
        const missing = ["date", "description", "amount"].filter((col) => !fields.includes(col));

        if (missing.length > 0) {
          resolve({
            transactions: [],
            skipped: results.data.length,
            error: `Missing required CSV column(s): ${missing.map((c) => c[0].toUpperCase() + c.slice(1)).join(", ")}. Expected Date, Description, Amount.`,
          });
          return;
        }

        const transactions: Transaction[] = [];
        let skipped = 0;
        const stamp = Date.now();

        results.data.forEach((row, index) => {
          const rawDate = getColumnValue(row, "date");
          const rawDescription = getColumnValue(row, "description");
          const rawAmount = getColumnValue(row, "amount");

          const date = normalizeDate(rawDate);
          const parsedAmount = parseAmount(rawAmount);

          if (!date || !rawDescription || parsedAmount === null) {
            skipped += 1;
            return;
          }

          const type = inferType(rawDescription, parsedAmount);
          const category = inferCategory(rawDescription, type);

          transactions.push({
            id: `tx-csv-${stamp}-${index}`,
            date,
            merchant: rawDescription,
            description: "Imported via CSV",
            category,
            account: "CSV Import",
            amount: Math.round(Math.abs(parsedAmount)),
            type,
            status: "cleared",
            source: "csv",
          });
        });

        if (transactions.length === 0) {
          resolve({
            transactions: [],
            skipped,
            error: "No valid rows found. Check Date, Description, and Amount values.",
          });
          return;
        }

        resolve({ transactions, skipped });
      },
      error: (err) => {
        resolve({
          transactions: [],
          skipped: 0,
          error: `Could not parse CSV file: ${err.message}`,
        });
      },
    });
  });
}

