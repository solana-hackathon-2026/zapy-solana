// Payment data in Supabase. The payment page is public, so this uses the service role, which
// bypasses row level security: the invoice id in the link is what grants access, and every
// other query filters by that invoice and its owner.
import type { SupabaseClient } from "@supabase/supabase-js";
import { isId } from "@/lib/invoices/input";
import type { StoredInvoiceStatus } from "@/lib/ui/invoice-status";
import type { CheckoutStore, Quote } from "./types";

const QUOTE_COLUMNS =
  "id, reference, rate_e8, rate_source, amount_eur_cents, total_units, main_units, tax_units, payout_wallet, tax_wallet, expires_at";

type Integer = number | string;

type QuoteRow = {
  id: string;
  reference: string;
  rate_e8: Integer;
  rate_source: string;
  amount_eur_cents: Integer;
  total_units: Integer;
  main_units: Integer;
  tax_units: Integer;
  payout_wallet: string;
  tax_wallet: string;
  expires_at: string;
};

const toQuote = (row: QuoteRow): Quote => ({
  id: row.id,
  reference: row.reference,
  rateE8: BigInt(row.rate_e8),
  rateSource: row.rate_source,
  amountEurCents: BigInt(row.amount_eur_cents),
  totalUnits: BigInt(row.total_units),
  mainUnits: BigInt(row.main_units),
  taxUnits: BigInt(row.tax_units),
  payoutWallet: row.payout_wallet,
  taxWallet: row.tax_wallet,
  expiresAt: new Date(row.expires_at),
});

/** Throws the database error. */
function unwrap<T>({ data, error }: { data: T; error: unknown }): T {
  if (error) throw error;
  return data;
}

export function createCheckoutStore(admin: SupabaseClient): CheckoutStore {
  return {
    async invoice(id) {
      if (!isId(id)) return null;
      const invoice = unwrap(
        await admin
          .from("invoices")
          .select("id, freelancer_id, number, description, amount_eur_cents, status")
          .eq("id", id)
          .maybeSingle(),
      ) as {
        id: string;
        freelancer_id: string;
        number: string;
        description: string;
        amount_eur_cents: Integer;
        status: StoredInvoiceStatus;
      } | null;
      if (!invoice) return null;
      const owner = unwrap(
        await admin
          .from("freelancers")
          .select("display_name, payout_wallet, tax_wallet, tax_percent, wallet_verified_at")
          .eq("id", invoice.freelancer_id)
          .single(),
      ) as {
        display_name: string | null;
        payout_wallet: string | null;
        tax_wallet: string | null;
        tax_percent: number;
        wallet_verified_at: string | null;
      };
      return {
        id: invoice.id,
        freelancerId: invoice.freelancer_id,
        number: invoice.number,
        description: invoice.description,
        amountEurCents: BigInt(invoice.amount_eur_cents),
        status: invoice.status,
        freelancer: {
          displayName: owner.display_name,
          payoutWallet: owner.payout_wallet,
          taxWallet: owner.tax_wallet,
          taxPercent: owner.tax_percent,
          walletVerifiedAt: owner.wallet_verified_at,
        },
      };
    },

    async quotes({ id, freelancerId }) {
      const rows = unwrap(
        await admin
          .from("payment_requests")
          .select(QUOTE_COLUMNS)
          .eq("invoice_id", id)
          .eq("freelancer_id", freelancerId)
          .order("created_at", { ascending: false }),
      );
      return (rows as QuoteRow[]).map(toQuote);
    },

    async createQuote({ id, freelancerId }, quote) {
      const row = unwrap(
        await admin
          .from("payment_requests")
          .insert({
            invoice_id: id,
            freelancer_id: freelancerId,
            reference: quote.reference,
            rate_e8: quote.rateE8.toString(),
            rate_source: quote.rateSource,
            amount_eur_cents: quote.amountEurCents.toString(),
            total_units: quote.totalUnits.toString(),
            main_units: quote.mainUnits.toString(),
            tax_units: quote.taxUnits.toString(),
            payout_wallet: quote.payoutWallet,
            tax_wallet: quote.taxWallet,
            expires_at: quote.expiresAt.toISOString(),
          })
          .select(QUOTE_COLUMNS)
          .single(),
      );
      return toQuote(row as QuoteRow);
    },

    async payments({ id, freelancerId }) {
      const rows = unwrap(
        await admin
          .from("payments")
          .select("payment_request_id, signature, status, review_reason")
          .eq("invoice_id", id)
          .eq("freelancer_id", freelancerId)
          .order("paid_at"),
      ) as { payment_request_id: string; signature: string; status: "confirmed" | "review"; review_reason: string | null }[];
      return rows.map((row) => ({
        quoteId: row.payment_request_id,
        signature: row.signature,
        status: row.status,
        reviewReason: row.review_reason,
      }));
    },

    async record({ id, freelancerId }, payment) {
      const { error } = await admin.from("payments").insert({
        payment_request_id: payment.quoteId,
        invoice_id: id,
        freelancer_id: freelancerId,
        signature: payment.signature,
        status: payment.status,
        review_reason: payment.reviewReason,
        main_units: payment.mainUnits.toString(),
        tax_units: payment.taxUnits.toString(),
        amount_eur_cents: payment.amountEurCents.toString(),
        rate_e8: payment.rateE8.toString(),
        paid_at: payment.paidAt.toISOString(),
      });
      if (!error) return "saved";
      // Unique violation: on the one confirmed payment per invoice, or on the signature.
      if (error.code !== "23505") throw error;
      return error.message.includes("payments_one_confirmed") ? "already_confirmed" : "duplicate";
    },

    async setStatus({ id, freelancerId }, status) {
      unwrap(
        await admin
          .from("invoices")
          .update({ status })
          .eq("id", id)
          .eq("freelancer_id", freelancerId)
          .in("status", status === "paid" ? ["open", "review"] : ["open"]),
      );
    },
  };
}
