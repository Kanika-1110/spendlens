import {
  index,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  boolean,
} from "drizzle-orm/pg-core";

export const transactionTypeEnum = pgEnum("transaction_type", ["income", "expense"]);
export const transactionSourceEnum = pgEnum("transaction_source", [
  "demo",
  "plaid",
  "csv",
  "manual",
]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  currency: text("currency").default("INR").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const plaidItems = pgTable(
  "plaid_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    itemId: text("item_id").notNull().unique(),
    institutionName: text("institution_name").notNull(),
    /** AES-256-GCM encrypted Plaid access token (`iv:tag:ciphertext`). */
    accessTokenEncrypted: text("access_token_encrypted").notNull(),
    /** Cursor used by Plaid `/transactions/sync` for incremental updates. */
    syncCursor: text("sync_cursor"),
    lastSyncedAt: timestamp("last_synced_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("plaid_items_user_idx").on(table.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    plaidItemId: uuid("plaid_item_id").references(() => plaidItems.id, {
      onDelete: "set null",
    }),
    externalAccountId: text("external_account_id"),
    name: text("name").notNull(),
    institution: text("institution").notNull(),
    mask: text("mask"),
    type: text("type").notNull(), // checking | savings | credit
    balance: numeric("balance", { precision: 14, scale: 2 }).notNull(),
    currency: text("currency").default("INR").notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("accounts_user_idx").on(table.userId)],
);

export const transactions = pgTable(
  "transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    externalTransactionId: text("external_transaction_id"),
    date: text("date").notNull(), // YYYY-MM-DD
    merchant: text("merchant").notNull(),
    description: text("description"),
    category: text("category").notNull(),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    type: transactionTypeEnum("type").notNull(),
    pending: boolean("pending").default(false).notNull(),
    source: transactionSourceEnum("source").default("manual").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("transactions_user_date_idx").on(table.userId, table.date),
    index("transactions_category_idx").on(table.category),
    uniqueIndex("transactions_external_id_uidx").on(table.externalTransactionId),
  ],
);

export const budgets = pgTable(
  "budgets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    category: text("category").notNull(),
    monthlyLimit: numeric("monthly_limit", { precision: 14, scale: 2 }).notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("budgets_user_category_uidx").on(table.userId, table.category)],
);

export const categoryRules = pgTable("category_rules", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  merchantContains: text("merchant_contains").notNull(),
  category: text("category").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

