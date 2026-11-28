"use server";

// Server Actions for invoices. Anyone can send a request to them, so each one checks the
// session (through invoiceStore) and validates its input, whatever the screen already did.
import { revalidatePath } from "next/cache";
import { invoiceStore } from "@/lib/invoices/data";
import type { InvoiceFormErrors } from "@/lib/invoices/form";
import { todayIso } from "@/lib/invoices/format";
import { checkInvoiceInput } from "@/lib/invoices/input";
import { logInvoiceError } from "@/lib/invoices/log";
import type { StoredInvoice } from "@/lib/invoices/store";

export type CreateInvoiceResult =
  | { ok: true; invoice: StoredInvoice }
  | { ok: false; code: "INVALID_INPUT"; errors: InvoiceFormErrors }
  | { ok: false; code: "SAVE_FAILED" };

export async function createInvoiceAction(input: unknown): Promise<CreateInvoiceResult> {
  // Outside "try": without a session it redirects, which must not be caught.
  const store = await invoiceStore();
  const checked = checkInvoiceInput(input, todayIso());
  if (!checked.ok) return { ok: false, code: "INVALID_INPUT", errors: checked.errors };
  try {
    const result = await store.create(checked.draft);
    if (result.outcome === "number_taken") {
      return { ok: false, code: "INVALID_INPUT", errors: { number: "You already have an invoice with this number." } };
    }
    if (result.outcome === "unknown_client") {
      return { ok: false, code: "INVALID_INPUT", errors: { clientId: "Choose a client." } };
    }
    revalidatePath("/invoices");
    return { ok: true, invoice: result.invoice };
  } catch (cause) {
    logInvoiceError("create failed", cause);
    return { ok: false, code: "SAVE_FAILED" };
  }
}
