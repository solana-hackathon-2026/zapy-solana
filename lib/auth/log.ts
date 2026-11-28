/**
 * The only way the login code writes to the log. Error messages and details are left out on
 * purpose: Supabase and Vonage can repeat phone numbers or codes in them.
 */
export function logAuthError(event: string, cause?: unknown) {
  const error = (typeof cause === "object" && cause !== null ? cause : {}) as Record<
    string,
    unknown
  >;
  const facts = ["name", "kind", "code", "status"]
    .map((key) => [key, error[key]] as const)
    .filter(
      ([, value]) =>
        // Words, five-character database codes and PostgREST codes: nothing that could be
        // a phone number or a login code.
        (typeof value === "string" &&
          /^([A-Za-z_-]{1,40}|[0-9A-Z]{5}|PGRST\d{3})$/.test(value)) ||
        (typeof value === "number" && value >= 100 && value < 600),
    )
    .map(([key, value]) => `${key}=${value}`);
  console.error([`auth: ${event}`, ...facts].join(" "));
}
