import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { isPlaidConfigured } from "@/lib/plaid";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function GET() {
  const supabaseConfigured = isSupabaseServerConfigured();
  const databaseConfigured = isDatabaseConfigured();
  const plaidConfigured = isPlaidConfigured();

  return NextResponse.json({
    status: "ok",
    mode: supabaseConfigured || (databaseConfigured && plaidConfigured) ? "live" : "demo",
    integrations: {
      supabase: supabaseConfigured,
      database: databaseConfigured,
      plaid: plaidConfigured,
      plaidEnv: process.env.PLAID_ENV ?? "sandbox",
    },
  });
}
