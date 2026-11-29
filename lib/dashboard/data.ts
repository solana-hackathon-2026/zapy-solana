// Home screen data for the panel. Each call checks the session.
import "server-only";
import { requireFreelancer } from "@/lib/auth/session";
import { logCheckoutError } from "@/lib/checkout/log";
import { createInvoiceStore } from "@/lib/invoices/store";
import { createSessionClient } from "@/lib/supabase/server";
import { createDashboardStore } from "./store";
import { summarize, type Dashboard } from "./summary";

/**
 * The signed-in freelancer's summary, or null when the database could not be read. Without a
 * session it redirects to the login page.
 */
export async function loadDashboard(): Promise<Dashboard | null> {
  // Outside the try: the redirect to the login page is thrown.
  const freelancerId = await requireFreelancer();
  try {
    const db = await createSessionClient();
    const [invoices, payments] = await Promise.all([
      createInvoiceStore(db, freelancerId).list(),
      createDashboardStore(db, freelancerId).payments(),
    ]);
    return summarize(invoices, payments);
  } catch (cause) {
    logCheckoutError("could not load the dashboard", cause);
    return null;
  }
}
