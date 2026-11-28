// Client data for the panel pages. Each call checks the session.
import "server-only";
import { requireFreelancer } from "@/lib/auth/session";
import { createSessionClient } from "@/lib/supabase/server";
import { createClientStore } from "./store";

/** The signed-in freelancer's clients. Without a session it redirects to the login page. */
export async function clientStore() {
  const freelancerId = await requireFreelancer();
  return createClientStore(await createSessionClient(), freelancerId);
}

export const listClients = async () => (await clientStore()).list();

export const getClient = async (id: string) => (await clientStore()).get(id);
