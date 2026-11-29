// Tax folder data for the panel. Each call checks the session.
import "server-only";
import { requireFreelancer } from "@/lib/auth/session";
import { createSessionClient } from "@/lib/supabase/server";
import type { Quarter } from "./quarter";
import { createTaxStore } from "./store";

/** The signed-in freelancer's payments in a quarter. Without a session it redirects to login. */
export async function taxPaymentsForQuarter(quarter: Quarter) {
  const freelancerId = await requireFreelancer();
  return createTaxStore(await createSessionClient(), freelancerId).listQuarter(quarter);
}
