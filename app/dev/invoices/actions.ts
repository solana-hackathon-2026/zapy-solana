"use server";

// The preview form: the real validation rules, and nothing is saved.
import type { CreateInvoiceResult } from "@/app/(freelancer)/invoices/actions";
import { todayIso } from "@/lib/invoices/format";
import { checkInvoiceInput } from "@/lib/invoices/input";
import { paymentPath } from "@/lib/invoices/store";

export async function checkInvoiceAction(input: unknown): Promise<CreateInvoiceResult> {
  const checked = checkInvoiceInput(input, todayIso());
  if (!checked.ok) return { ok: false, code: "INVALID_INPUT", errors: checked.errors };
  // A number to try the message shown when saving fails.
  if (checked.draft.number.toLowerCase() === "fail") return { ok: false, code: "SAVE_FAILED" };
  const { number, description, amountEurCents, dueDate } = checked.draft;
  // An existing sample, so the detail view has something to show.
  const id = "sample-4";
  return {
    ok: true,
    invoice: {
      id,
      number,
      clientName: "Sample client",
      description,
      amountEurCents,
      status: "open",
      dueDate,
      createdAt: todayIso(),
      paymentPath: paymentPath(id),
    },
  };
}
