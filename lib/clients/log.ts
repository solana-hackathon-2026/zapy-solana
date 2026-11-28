/**
 * Database error messages can repeat the client's data, so only the error code is logged.
 */
export function logClientError(event: string, cause: unknown) {
  const code = (cause as { code?: unknown } | null)?.code;
  const safe = typeof code === "string" && /^([0-9A-Z]{5}|PGRST\d{3})$/.test(code) ? ` code=${code}` : "";
  console.error(`clients: ${event}${safe}`);
}
