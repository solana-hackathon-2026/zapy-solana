/** Only the database error code is logged: messages can repeat account data. */
export function logWalletError(event: string, cause: unknown) {
  const code = (cause as { code?: unknown } | null)?.code;
  const safe = typeof code === "string" && /^([0-9A-Z]{5}|PGRST\d{3})$/.test(code) ? ` code=${code}` : "";
  console.error(`wallets: ${event}${safe}`);
}
