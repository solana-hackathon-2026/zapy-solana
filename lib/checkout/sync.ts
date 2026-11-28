// Turns what arrived on chain into recorded payments and the invoice's status.
import { findPayments } from "@/lib/solana/find";
import { classifyPayment } from "@/lib/solana/verify";
import type { CheckoutInvoice, CheckoutState, CheckoutStore, NewPayment, Quote } from "./types";

const atLeastZero = (units: bigint) => (units > 0n ? units : 0n);

/**
 * Reads the chain for these quotes and records each new transaction that moved money to the
 * freelancer. Safe to repeat: a transaction is recorded once.
 */
export async function recordPayments(store: CheckoutStore, invoice: CheckoutInvoice, quotes: readonly Quote[]) {
  const found = [];
  // One quote at a time: the public RPC limits how fast it can be asked.
  for (const quote of quotes) {
    for (const payment of await findPayments(quote, { issuedReference: true })) found.push({ quote, ...payment });
  }
  if (found.length === 0) return;

  const recorded = await store.payments(invoice);
  const known = new Set(recorded.map((payment) => payment.signature));
  let paid = invoice.status === "paid" || recorded.some((payment) => payment.status === "confirmed");

  // Oldest first, so the first good payment is the confirmed one.
  found.sort((a, b) => a.paidAt.getTime() - b.paidAt.getTime());
  for (const { quote, signature, result, paidAt } of found) {
    if (known.has(signature)) continue;
    const outcome = classifyPayment(result, { paidAt, quoteExpiresAt: quote.expiresAt, invoiceAlreadyPaid: paid });
    if (outcome.status === "ignored") continue;

    const reason = invoice.status === "void" ? "INVOICE_VOID" : outcome.status === "review" ? outcome.reason : null;
    const payment: NewPayment = {
      quoteId: quote.id,
      signature,
      status: reason ? "review" : "confirmed",
      reviewReason: reason,
      mainUnits: result.ok ? quote.mainUnits : atLeastZero(result.mainReceived),
      taxUnits: result.ok ? quote.taxUnits : atLeastZero(result.taxReceived),
      amountEurCents: quote.amountEurCents,
      rateE8: quote.rateE8,
      paidAt,
    };
    let saved = await store.record(invoice, payment);
    // Another request confirmed a payment in the meantime.
    if (saved === "already_confirmed") {
      paid = true;
      saved = await store.record(invoice, { ...payment, status: "review", reviewReason: "ALREADY_PAID" });
    }
    known.add(signature);
    if (saved === "saved" && payment.status === "confirmed") paid = true;
  }
}

/**
 * The invoice's state from its recorded payments. It also brings the stored status up to date,
 * in case an earlier request saved a payment and failed before updating the invoice.
 */
export async function invoiceState(
  store: CheckoutStore,
  invoice: CheckoutInvoice,
): Promise<{ state: CheckoutState; quoteId?: string }> {
  const payments = await store.payments(invoice);
  const confirmed = payments.find((payment) => payment.status === "confirmed");
  const review = payments.find((payment) => payment.status === "review");

  if (invoice.status !== "void") {
    if (confirmed && invoice.status !== "paid") await store.setStatus(invoice, "paid");
    else if (!confirmed && review && invoice.status === "open") await store.setStatus(invoice, "review");
  }

  if (confirmed || invoice.status === "paid") {
    return { state: { status: "paid", signature: confirmed?.signature }, quoteId: confirmed?.quoteId };
  }
  if (review) {
    return {
      state: { status: "review", signature: review.signature, code: review.reviewReason ?? undefined },
      quoteId: review.quoteId,
    };
  }
  if (invoice.status === "void") return { state: { status: "void" } };
  if (invoice.status === "review") return { state: { status: "review" } };
  return { state: { status: "pending" } };
}
