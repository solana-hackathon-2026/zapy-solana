import type { StoredInvoiceStatus } from "@/lib/ui/invoice-status";

/** What the public payment page needs about an invoice. Nothing about the client. */
export type CheckoutInvoice = {
  id: string;
  freelancerId: string;
  number: string;
  description: string;
  amountEurCents: bigint;
  status: StoredInvoiceStatus;
  freelancer: {
    displayName: string | null;
    payoutWallet: string | null;
    taxWallet: string | null;
    taxPercent: number;
    walletVerifiedAt: string | null;
  };
};

/** A row of `public.payment_requests`: the amounts and wallets of one payment link. */
export type Quote = {
  id: string;
  reference: string;
  rateE8: bigint;
  rateSource: string;
  amountEurCents: bigint;
  totalUnits: bigint;
  mainUnits: bigint;
  taxUnits: bigint;
  payoutWallet: string;
  taxWallet: string;
  expiresAt: Date;
};

export type NewQuote = Omit<Quote, "id">;

/** A row of `public.payments`. */
export type NewPayment = {
  quoteId: string;
  signature: string;
  status: "confirmed" | "review";
  reviewReason: string | null;
  mainUnits: bigint;
  taxUnits: bigint;
  amountEurCents: bigint;
  rateE8: bigint;
  paidAt: Date;
};

export type RecordedPayment = Pick<NewPayment, "quoteId" | "signature" | "status" | "reviewReason">;

/** What the payer is shown. A paid or reviewed invoice may have no recorded transaction. */
export type CheckoutState =
  | { status: "pending" }
  | { status: "expired" }
  | { status: "void" }
  | { status: "paid"; signature?: string }
  | { status: "review"; signature?: string; code?: string };

export type CheckoutStore = {
  invoice(id: string): Promise<CheckoutInvoice | null>;
  /** Newest first. */
  quotes(invoice: CheckoutInvoice): Promise<Quote[]>;
  createQuote(invoice: CheckoutInvoice, quote: NewQuote): Promise<Quote>;
  payments(invoice: CheckoutInvoice): Promise<RecordedPayment[]>;
  /** "duplicate": the transaction is already recorded. "already_confirmed": the invoice has its payment. */
  record(invoice: CheckoutInvoice, payment: NewPayment): Promise<"saved" | "duplicate" | "already_confirmed">;
  /** "paid" from open or review; "review" only from open. Never moves an invoice back. */
  setStatus(invoice: CheckoutInvoice, status: "paid" | "review"): Promise<void>;
};
