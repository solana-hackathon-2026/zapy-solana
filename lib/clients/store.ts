// Clients in Supabase. Pass the session client, so row level security applies. Every query
// also filters by owner, so a mistake in one layer does not expose another account.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Client, ClientData } from "./schema";

const TABLE = "clients";
const COLUMNS = "id, name, legal_name, address, vat_id, country, language, email, phone, website, created_at";

type Row = {
  id: string;
  name: string;
  legal_name: string | null;
  address: string | null;
  vat_id: string | null;
  country: string;
  language: string;
  email: string | null;
  phone: string | null;
  website: string | null;
  created_at: string;
};

const toClient = ({ legal_name, vat_id, created_at, language, ...row }: Row): Client => ({
  ...row,
  language: language as Client["language"],
  legalName: legal_name,
  vatId: vat_id,
  createdAt: created_at,
});

const toColumns = ({ legalName, vatId, ...data }: ClientData) => ({ ...data, legal_name: legalName, vat_id: vatId });

/** Anything else cannot be an id, and the database would answer with an error. */
export const isClientId = (id: unknown): id is string =>
  typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

/** Throws the database error. */
function unwrap<T>({ data, error }: { data: T; error: unknown }): T {
  if (error) throw error;
  return data;
}

export function createClientStore(db: SupabaseClient, freelancerId: string) {
  return {
    /** Ordered by name. */
    async list(): Promise<Client[]> {
      const rows = unwrap(await db.from(TABLE).select(COLUMNS).eq("freelancer_id", freelancerId).order("name"));
      return (rows as Row[]).map(toClient);
    },

    async get(id: string): Promise<Client | null> {
      if (!isClientId(id)) return null;
      const row = unwrap(
        await db.from(TABLE).select(COLUMNS).eq("freelancer_id", freelancerId).eq("id", id).maybeSingle(),
      );
      return row ? toClient(row as Row) : null;
    },

    async create(data: ClientData): Promise<Client> {
      const row = unwrap(
        await db
          .from(TABLE)
          .insert({ ...toColumns(data), freelancer_id: freelancerId })
          .select(COLUMNS)
          .single(),
      );
      return toClient(row as Row);
    },

    /** Null when this account has no such client. */
    async update(id: string, data: ClientData): Promise<Client | null> {
      if (!isClientId(id)) return null;
      const row = unwrap(
        await db
          .from(TABLE)
          .update(toColumns(data))
          .eq("freelancer_id", freelancerId)
          .eq("id", id)
          .select(COLUMNS)
          .maybeSingle(),
      );
      return row ? toClient(row as Row) : null;
    },

    /** "has_invoices": the database keeps a client that was invoiced. */
    async remove(id: string): Promise<"removed" | "not_found" | "has_invoices"> {
      if (!isClientId(id)) return "not_found";
      const { data, error } = await db
        .from(TABLE)
        .delete()
        .eq("freelancer_id", freelancerId)
        .eq("id", id)
        .select("id");
      // Foreign key violation: an invoice points to this client.
      if (error?.code === "23503") return "has_invoices";
      if (error) throw error;
      return data?.length ? "removed" : "not_found";
    },
  };
}
