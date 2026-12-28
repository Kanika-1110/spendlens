import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { plaidItems } from "@/db/schema";
import { encryptSecret } from "@/lib/crypto";
import { getPlaidClient } from "@/lib/plaid";

const bodySchema = z.object({
  publicToken: z.string().min(1),
  institutionName: z.string().min(1).default("Connected Institution"),
  userId: z.string().uuid(),
});

export async function POST(request: Request) {
  const plaid = getPlaidClient();
  const db = getDb();

  if (!plaid || !db) {
    return NextResponse.json(
      {
        error: "Plaid and PostgreSQL must be configured in .env.local to link bank accounts.",
        mode: "demo",
      },
      { status: 503 },
    );
  }

  try {
    const raw = await request.json();
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload.", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { publicToken, institutionName, userId } = parsed.data;
    const exchange = await plaid.item.exchangePublicToken({ public_token: publicToken });
    const accessTokenEncrypted = encryptSecret(exchange.access_token);

    await db
      .insert(plaidItems)
      .values({
        userId,
        itemId: exchange.item_id,
        institutionName,
        accessTokenEncrypted,
      })
      .onConflictDoNothing();

    return NextResponse.json({
      itemId: exchange.item_id,
      institutionName,
      connected: true,
    });
  } catch (error) {
    console.error("Failed to exchange Plaid public token:", error);
    return NextResponse.json({ error: "Unable to exchange Plaid token." }, { status: 500 });
  }
}
