import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { plaidItems } from "@/db/schema";
import { decryptSecret } from "@/lib/crypto";
import { getPlaidClient } from "@/lib/plaid";

const bodySchema = z.object({
  itemId: z.string().min(1),
});

export async function POST(request: Request) {
  const plaid = getPlaidClient();
  const db = getDb();

  if (!plaid || !db) {
    return NextResponse.json(
      {
        error: "Plaid and PostgreSQL are not configured. Running in Demo Mode.",
        mode: "demo",
      },
      { status: 503 },
    );
  }

  try {
    const raw = await request.json();
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "itemId is required." }, { status: 400 });
    }

    const [item] = await db
      .select()
      .from(plaidItems)
      .where(eq(plaidItems.itemId, parsed.data.itemId))
      .limit(1);

    if (!item) {
      return NextResponse.json({ error: "Plaid item not found." }, { status: 404 });
    }

    const accessToken = decryptSecret(item.accessTokenEncrypted);
    let cursor = item.syncCursor ?? undefined;
    let hasMore = true;
    let addedCount = 0;
    let modifiedCount = 0;
    let removedCount = 0;

    while (hasMore) {
      const response = await plaid.transactions.sync({ access_token: accessToken, cursor });
      addedCount += response.added.length;
      modifiedCount += response.modified.length;
      removedCount += response.removed.length;
      cursor = response.next_cursor;
      hasMore = response.has_more;
    }

    await db
      .update(plaidItems)
      .set({ syncCursor: cursor ?? null, lastSyncedAt: new Date() })
      .where(eq(plaidItems.id, item.id));

    return NextResponse.json({
      itemId: item.itemId,
      added: addedCount,
      modified: modifiedCount,
      removed: removedCount,
      cursorUpdated: Boolean(cursor),
    });
  } catch (error) {
    console.error("Failed to sync Plaid transactions:", error);
    return NextResponse.json({ error: "Unable to sync transactions." }, { status: 500 });
  }
}
