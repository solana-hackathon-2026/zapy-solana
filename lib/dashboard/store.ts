// Payments in Supabase for the home screen. Pass the session client, so row level security
// applies. The query also filters by owner.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DashboardPayment } from "./summary";

const COLUMNS =
  "signature, status, main_units, tax_units, paid_at, payment_requests(invoices(id, number, clients(name)))";

type Row = {
  signature: string;
  status: DashboardPayment["status"];
  main_units: number | string;
  tax_units: number | string;
  paid_at: string;
  payment_requests: {
    invoices: { id: string; number: string; clients: { name: string } | null } | null;
  } | null;
};

function toPayment(row: Row): DashboardPayment {
  const invoice = row.payment_requests?.invoices;
  return {
    signature: row.signature,
    status: row.status,
    mainUnits: BigInt(row.main_units),
    taxUnits: BigInt(row.tax_units),
    paidOn: row.paid_at.slice(0, 10),
    invoiceId: invoice?.id ?? "",
    invoiceNumber: invoice?.number ?? "",
    clientName: invoice?.clients?.name ?? "",
  };
}

export function createDashboardStore(db: SupabaseClient, freelancerId: string) {
  return {
    /** The freelancer's recorded payments, newest first. */
    async payments(): Promise<DashboardPayment[]> {
      const { data, error } = await db
        .from("payments")
        .select(COLUMNS)
        .eq("freelancer_id", freelancerId)
        .order("paid_at", { ascending: false });
      if (error) throw error;
      return (data as unknown as Row[]).map(toPayment);
    },
  };
}
