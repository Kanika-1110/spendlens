import { PlaidClient, PlaidEnvironment } from "plaid";

export function isPlaidConfigured(): boolean {
  return Boolean(process.env.PLAID_CLIENT_ID && process.env.PLAID_SECRET);
}

export function getPlaidClient(): PlaidClient | null {
  const clientId = process.env.PLAID_CLIENT_ID;
  const secret = process.env.PLAID_SECRET;
  const environment =
    process.env.PLAID_ENV === "production"
      ? PlaidEnvironment.Production
      : PlaidEnvironment.Sandbox;

  if (!clientId || !secret) {
    return null;
  }

  return new PlaidClient({
    environment,
    clientId,
    secret,
  });
}
