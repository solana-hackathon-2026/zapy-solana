// Confirmed payments for the tax folder, from Supabase. Pass the session client so row level
// security applies; every query also filters by owner, so one layer failing does not expose
// another account. Fed by stored payments (#9): until then it is empty for real accounts.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TaxPayment } from "./demo";
import { quarterRange, type Quarter } from "./quarter";

const COLUMNS =
  "signature, main_units, tax_units, amount_eur_cents, rate_e8, paid_at, payment_requests(invoices(number, clients(name, country)))";

type Row = {
  signature: string;
  main_units: number | string;
  tax_units: number | string;
  amount_eur_cents: number | string;
  rate_e8: number | string;
  paid_at: string;
  payment_requests: { invoices: { number: string; clients: { name: string; country: string } | null } | null } | null;
};

export function toTaxPayment(row: Row): TaxPayment {
  const invoice = row.payment_requests?.invoices;
  const mainUnits = BigInt(row.main_units);
  const taxUnits = BigInt(row.tax_units);
  return {
    paidAt: row.paid_at.slice(0, 10),
    invoice: invoice?.number ?? "",
    client: invoice?.clients?.name ?? "",
    country: invoice?.clients?.country ?? "",
    eurCents: BigInt(row.amount_eur_cents),
    rateE8: BigInt(row.rate_e8),
    usdcUnits: mainUnits + taxUnits,
    mainUnits,
    taxUnits,
    signature: row.signature,
  };
}

export function createTaxStore(supabase: SupabaseClient, freelancerId: string) {
  return {
    /** The freelancer's confirmed payments in one quarter, oldest first. */
    async listQuarter(quarter: Quarter): Promise<TaxPayment[]> {
      const { start, end } = quarterRange(quarter);
      const { data, error } = await supabase
        .from("payments")
        .select(COLUMNS)
        .eq("freelancer_id", freelancerId)
        .eq("status", "confirmed")
        .gte("paid_at", start)
        .lt("paid_at", end)
        .order("paid_at", { ascending: true });
      if (error) throw new Error("Could not load the tax folder");
      return ((data ?? []) as unknown as Row[]).map(toTaxPayment);
    },
  };
}
