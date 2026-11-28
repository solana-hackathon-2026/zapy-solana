// Invoice data for the panel pages. Each call checks the session.
import "server-only";
import { requireFreelancer } from "@/lib/auth/session";
import { createSessionClient } from "@/lib/supabase/server";
import { createInvoiceStore } from "./store";

/** The signed-in freelancer's invoices. Without a session it redirects to the login page. */
export async function invoiceStore() {
  const freelancerId = await requireFreelancer();
  return createInvoiceStore(await createSessionClient(), freelancerId);
}

export const listInvoices = async () => (await invoiceStore()).list();

export const getInvoice = async (id: string) => (await invoiceStore()).get(id);
