// What the settings page shows. Each call checks the session.
import "server-only";
import { requireFreelancer } from "@/lib/auth/session";
import { createSessionClient } from "@/lib/supabase/server";
import { getWalletSettings } from "@/lib/wallets/data";

export async function getSettings() {
  const account = await requireFreelancer();
  const db = await createSessionClient();
  const [wallets, profile] = await Promise.all([
    getWalletSettings(),
    db.from("freelancers").select("display_name").eq("id", account).single(),
  ]);
  if (profile.error) throw profile.error;
  return { ...wallets, displayName: (profile.data.display_name as string | null) ?? "" };
}
