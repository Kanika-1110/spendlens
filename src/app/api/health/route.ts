import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { isPlaidConfigured } from "@/lib/plaid";

export async function GET() {
  const databaseConfigured = isDatabaseConfigured();
  const plaidConfigured = isPlaidConfigured();

  return NextResponse.json({
    status: "ok",
    mode: databaseConfigured && plaidConfigured ? "live" : "demo",
    integrations: {
      database: databaseConfigured,
      plaid: plaidConfigured,
      plaidEnv: process.env.PLAID_ENV ?? "sandbox",
    },
  });
}

