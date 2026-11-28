export const MAX_AMOUNT_CENTS = 100_000_000n;
export const MAX_NUMBER_LENGTH = 30;
export const MAX_DESCRIPTION_LENGTH = 500;

export type InvoiceFormValues = {
  clientId: string;
  number: string;
  description: string;
  amount: string;
  dueDate: string;
};

export type InvoiceDraft = {
  clientId: string;
  number: string;
  description: string;
  amountEurCents: bigint;
  dueDate: string | null;
};

export type InvoiceFormErrors = Partial<Record<keyof InvoiceFormValues, string>>;

export type InvoiceFormResult = { ok: true; draft: InvoiceDraft } | { ok: false; errors: InvoiceFormErrors };

/** Parses "1200", "1200.5" or "1200,50" into integer cents, without floating point. */
export function parseEuroCents(input: string): bigint | null {
  const match = /^(\d{1,9})(?:[.,](\d{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  return BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2, "0"));
}

/** `today` is an ISO "YYYY-MM-DD" date. The server must repeat these checks when saving (#8). */
export function validateInvoice(
  values: InvoiceFormValues,
  context: { today: string; usedNumbers: readonly string[] },
): InvoiceFormResult {
  const errors: InvoiceFormErrors = {};
  const number = values.number.trim();
  const description = values.description.trim();
  const cents = parseEuroCents(values.amount);

  if (!values.clientId) errors.clientId = "Choose a client.";

  if (!number) errors.number = "Enter an invoice number.";
  else if (number.length > MAX_NUMBER_LENGTH) errors.number = `Use ${MAX_NUMBER_LENGTH} characters or fewer.`;
  else if (context.usedNumbers.includes(number)) errors.number = "You already have an invoice with this number.";

  if (!description) errors.description = "Describe what you are charging for.";
  else if (description.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Use ${MAX_DESCRIPTION_LENGTH} characters or fewer.`;
  }

  if (cents === null) errors.amount = "Enter an amount such as 1200.50.";
  else if (cents <= 0n) errors.amount = "The amount must be more than 0.";
  else if (cents > MAX_AMOUNT_CENTS) errors.amount = "The maximum is 1,000,000 EUR.";

  if (values.dueDate && values.dueDate < context.today) errors.dueDate = "The due date cannot be in the past.";

  if (Object.keys(errors).length > 0 || cents === null) return { ok: false, errors };
  return {
    ok: true,
    draft: { clientId: values.clientId, number, description, amountEurCents: cents, dueDate: values.dueDate || null },
  };
}
