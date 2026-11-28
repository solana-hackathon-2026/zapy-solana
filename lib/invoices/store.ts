// Invoices in Supabase. Pass the session client, so row level security applies. Every query
// also filters by owner, so a mistake in one layer does not expose another account.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { StoredInvoiceStatus } from "@/lib/ui/invoice-status";
import type { InvoiceDraft } from "./form";
import { isId } from "./input";
import type { Invoice } from "./types";

const TABLE = "invoices";
const COLUMNS = "id, number, description, amount_eur_cents, status, due_date, created_at, clients(name)";

type Row = {
  id: string;
  number: string;
  description: string;
  amount_eur_cents: number | string;
  status: StoredInvoiceStatus;
  due_date: string | null;
  created_at: string;
  clients: { name: string } | null;
};

/** The public page where the client pays. Paying it arrives with stored payment requests (#9). */
export const paymentPath = (invoiceId: string) => `/pay/${invoiceId}`;

export type StoredInvoice = Invoice & { paymentPath: string };

const toInvoice = (row: Row): StoredInvoice => ({
  id: row.id,
  number: row.number,
  clientName: row.clients?.name ?? "",
  description: row.description,
  // Whole cents, at most 100,000,000: exact as a JSON number.
  amountEurCents: BigInt(row.amount_eur_cents),
  status: row.status,
  dueDate: row.due_date,
  createdAt: row.created_at.slice(0, 10),
  paymentPath: paymentPath(row.id),
});

export type CreateOutcome =
  | { outcome: "created"; invoice: StoredInvoice }
  | { outcome: "number_taken" }
  | { outcome: "unknown_client" };

export function createInvoiceStore(db: SupabaseClient, freelancerId: string) {
  return {
    /** Newest first. */
    async list(): Promise<StoredInvoice[]> {
      const { data, error } = await db
        .from(TABLE)
        .select(COLUMNS)
        .eq("freelancer_id", freelancerId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as unknown as Row[]).map(toInvoice);
    },

    async get(id: string): Promise<StoredInvoice | null> {
      if (!isId(id)) return null;
      const { data, error } = await db
        .from(TABLE)
        .select(COLUMNS)
        .eq("freelancer_id", freelancerId)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data ? toInvoice(data as unknown as Row) : null;
    },

    /** The database sets the status to "open" and does not let the user choose it. */
    async create(draft: InvoiceDraft): Promise<CreateOutcome> {
      const { data, error } = await db
        .from(TABLE)
        .insert({
          freelancer_id: freelancerId,
          client_id: draft.clientId,
          number: draft.number,
          description: draft.description,
          amount_eur_cents: draft.amountEurCents.toString(),
          due_date: draft.dueDate,
        })
        .select(COLUMNS)
        .single();
      // Unique violation: this account already has the number.
      if (error?.code === "23505") return { outcome: "number_taken" };
      // Foreign key violation: the client does not exist in this account.
      if (error?.code === "23503") return { outcome: "unknown_client" };
      if (error) throw error;
      return { outcome: "created", invoice: toInvoice(data as unknown as Row) };
    },
  };
}
