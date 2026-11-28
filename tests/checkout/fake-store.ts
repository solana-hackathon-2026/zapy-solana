import type { CheckoutInvoice, CheckoutStore, NewQuote, Quote, RecordedPayment } from "@/lib/checkout/types";

export const INVOICE_ID = "33333333-3333-3333-3333-333333333333";
export const PAYOUT = "So11111111111111111111111111111111111111112";
export const TAX = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const NOW = new Date("2026-11-28T10:00:00Z");

export const invoice = (changes: Partial<CheckoutInvoice> = {}): CheckoutInvoice => ({
  id: INVOICE_ID,
  freelancerId: "11111111-1111-1111-1111-111111111111",
  number: "2026-010",
  description: "Design work",
  amountEurCents: 10_000n,
  status: "open",
  freelancer: {
    displayName: "Ada",
    payoutWallet: PAYOUT,
    taxWallet: TAX,
    taxPercent: 20,
    walletVerifiedAt: "2026-11-27T10:00:00Z",
  },
  ...changes,
});

export const quote = (changes: Partial<Quote> = {}): Quote => ({
  id: "quote-1",
  reference: "11111111111111111111111111111111",
  rateE8: 110_000_000n,
  rateSource: "fixed-demo-rate",
  amountEurCents: 10_000n,
  totalUnits: 110_000_000n,
  mainUnits: 88_000_000n,
  taxUnits: 22_000_000n,
  payoutWallet: PAYOUT,
  taxWallet: TAX,
  expiresAt: new Date(NOW.getTime() + 15 * 60_000),
  ...changes,
});

/** In memory, with the database's unique rules and status changes. */
export function fakeStore(stored: CheckoutInvoice = invoice(), quotes: Quote[] = [quote()]) {
  const payments: RecordedPayment[] = [];
  const store: CheckoutStore = {
    invoice: async (id) => (id === stored.id ? { ...stored } : null),
    quotes: async () => [...quotes],
    createQuote: async (_invoice, created: NewQuote) => {
      const saved = { ...created, id: `quote-${quotes.length + 1}` };
      quotes.unshift(saved);
      return saved;
    },
    payments: async () => [...payments],
    record: async (_invoice, payment) => {
      if (payments.some((item) => item.signature === payment.signature)) return "duplicate";
      if (payment.status === "confirmed" && payments.some((item) => item.status === "confirmed")) {
        return "already_confirmed";
      }
      payments.push(payment);
      return "saved";
    },
    setStatus: async (_invoice, status) => {
      if (stored.status === "open" || (status === "paid" && stored.status === "review")) stored.status = status;
    },
  };
  return { store, stored, quotes, payments };
}
