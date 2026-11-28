// Wallet data for the panel. Each call checks the session.
import "server-only";
import { requireFreelancer } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createWalletStore } from "./store";

/** The signed-in freelancer's wallet store. Without a session it redirects to the login page. */
export async function walletContext() {
  const account = await requireFreelancer();
  return { account, store: createWalletStore(createAdminClient(), account) };
}

export const getWalletSettings = async () => (await walletContext()).store.settings();
