// The server's check of a new invoice. It repeats the form's rules, since anyone can send a
// request, and adds what the form cannot guarantee: real types, ids and dates.
import { validateInvoice, type InvoiceDraft, type InvoiceFormErrors, type InvoiceFormValues } from "./form";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

/** "YYYY-MM-DD" naming a day that exists. */
export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Longer values are cut here and then rejected by the length rules. */
const MAX_INPUT = 1_000;

/** `input` uses the form's field names; the amount is text in euros, such as "1200.50". */
export function checkInvoiceInput(
  input: unknown,
  today: string,
): { ok: true; draft: InvoiceDraft } | { ok: false; errors: InvoiceFormErrors } {
  const source = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const text = (name: keyof InvoiceFormValues) => {
    const value = source[name];
    return typeof value === "string" ? value.slice(0, MAX_INPUT) : "";
  };
  const values: InvoiceFormValues = {
    clientId: text("clientId"),
    number: text("number"),
    description: text("description"),
    amount: text("amount"),
    dueDate: text("dueDate"),
  };

  // Repeated numbers are caught by the database, which is the only reliable place.
  const result = validateInvoice(values, { today, usedNumbers: [] });
  const errors: InvoiceFormErrors = result.ok ? {} : result.errors;
  if (values.clientId && !isId(values.clientId)) errors.clientId = "Choose a client.";
  if (values.dueDate && !isIsoDate(values.dueDate)) errors.dueDate = "Enter a valid date.";

  return result.ok && Object.keys(errors).length === 0 ? result : { ok: false, errors };
}
