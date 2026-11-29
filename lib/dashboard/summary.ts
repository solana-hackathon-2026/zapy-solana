// What the panel's home screen shows, computed from the stored invoices and payments.
import type { Invoice } from "@/lib/invoices/types";

export const RECENT_PAYMENTS = 5;

export type DashboardPayment = {
  signature: string;
  /** A payment in review has a wrong amount, came late or came twice. */
  status: "confirmed" | "review";
  /** What arrived, in both wallets. */
  mainUnits: bigint;
  taxUnits: bigint;
  paidOn: string;
  invoiceId: string;
  invoiceNumber: string;
  clientName: string;
};

type Total = { count: number; eurCents: bigint };

export type Dashboard = {
  invoiceCount: number;
  /** Overdue invoices count as open. Cancelled ones are left out. */
  totals: Record<"open" | "review" | "paid", Total>;
  /** From confirmed payments only. */
  receivedUnits: bigint;
  taxUnits: bigint;
  /** Newest first. */
  recent: DashboardPayment[];
};

/** `payments` come newest first. */
export function summarize(invoices: readonly Invoice[], payments: readonly DashboardPayment[]): Dashboard {
  const totals = {
    open: { count: 0, eurCents: 0n },
    review: { count: 0, eurCents: 0n },
    paid: { count: 0, eurCents: 0n },
  };
  for (const { status, amountEurCents } of invoices) {
    if (status === "void") continue;
    totals[status].count += 1;
    totals[status].eurCents += amountEurCents;
  }
  let receivedUnits = 0n;
  let taxUnits = 0n;
  for (const payment of payments) {
    if (payment.status !== "confirmed") continue;
    receivedUnits += payment.mainUnits + payment.taxUnits;
    taxUnits += payment.taxUnits;
  }
  return {
    invoiceCount: invoices.length,
    totals,
    receivedUnits,
    taxUnits,
    recent: payments.slice(0, RECENT_PAYMENTS),
  };
}
