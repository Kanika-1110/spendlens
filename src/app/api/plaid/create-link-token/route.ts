import { NextResponse } from "next/server";
import { z } from "zod";
import { getPlaidClient } from "@/lib/plaid";

const bodySchema = z.object({
  userId: z.string().min(1).default("demo-user"),
});

export async function POST(request: Request) {
  const plaid = getPlaidClient();
  if (!plaid) {
    return NextResponse.json(
      {
        error:
          "Plaid credentials are not configured. Set PLAID_CLIENT_ID and PLAID_SECRET in .env.local.",
        mode: "demo",
      },
      { status: 503 },
    );
  }

  try {
    const raw = await request.json().catch(() => ({}));
    const { userId } = bodySchema.parse(raw);

    const response = await plaid.link.createToken({
      user: { client_user_id: userId },
      client_name: "Personal Finance Dashboard",
      products: ["transactions"],
      country_codes: ["US", "CA", "GB"],
      language: "en",
    });

    return NextResponse.json({ linkToken: response.link_token });
  } catch (error) {
    console.error("Failed to create Plaid link token:", error);
    return NextResponse.json({ error: "Unable to create Plaid link token." }, { status: 500 });
  }
}
