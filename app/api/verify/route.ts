import { checkoutStore } from "@/lib/checkout/data";
import { logCheckoutError } from "@/lib/checkout/log";
import { isCurrent, readyWallets } from "@/lib/checkout/quote";
import { invoiceState, recordPayments } from "@/lib/checkout/sync";
import type { CheckoutState } from "@/lib/checkout/types";
import { DEMO_INVOICE_ID, getPaymentRequest } from "@/lib/payments";
import { findPayments } from "@/lib/solana/find";
import { summarizePayments } from "@/lib/solana/verify";

// The payment page asks here while it waits. For a stored invoice (`invoice` in the URL) the
// result is recorded; the demo only reads the chain.
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const reference = query.get("ref");
  const invoiceId = query.get("invoice");
  try {
    const state = invoiceId
      ? await checkInvoice(invoiceId, reference)
      : await checkDemo(reference);
    if (!state) return Response.json({ code: "PAYMENT_NOT_FOUND" }, { status: 404 });
    return Response.json(state, { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    logCheckoutError("verification failed", cause);
    return Response.json({ code: "CHECK_UNAVAILABLE" }, { status: 502 });
  }
}

async function checkDemo(reference: string | null): Promise<CheckoutState | null> {
  const payment = await getPaymentRequest(DEMO_INVOICE_ID, reference);
  return payment ? summarizePayments(await findPayments(payment)) : null;
}

/** The reference must be one the server saved for this invoice. */
async function checkInvoice(id: string, reference: string | null): Promise<CheckoutState | null> {
  const store = checkoutStore();
  const invoice = await store.invoice(id);
  if (!invoice) return null;
  const quote = (await store.quotes(invoice)).find((item) => item.reference === reference);
  if (!quote) return null;

  await recordPayments(store, invoice, [quote]);
  const { state } = await invoiceState(store, invoice);
  if (state.status !== "pending") return state;
  const wallets = readyWallets(invoice);
  return wallets && isCurrent(quote, invoice, wallets, new Date()) ? state : { status: "expired" };
}
