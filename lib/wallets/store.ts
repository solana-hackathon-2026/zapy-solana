// Wallets in Supabase. `admin` uses the service role, which bypasses row level security, so
// every query here filters by the owner. The owner id must come from the session.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { WalletStore } from "./link";

/** Throws the database error. */
function unwrap<T>({ data, error }: { data: T; error: unknown }): T {
  if (error) throw error;
  return data;
}

export function createWalletStore(admin: SupabaseClient, freelancerId: string): WalletStore {
  return {
    async settings() {
      const row = unwrap(
        await admin
          .from("freelancers")
          .select("payout_wallet, tax_wallet, tax_percent, wallet_verified_at")
          .eq("id", freelancerId)
          .single(),
      ) as { payout_wallet: string | null; tax_wallet: string | null; tax_percent: number; wallet_verified_at: string | null };
      return {
        payoutWallet: row.payout_wallet,
        taxWallet: row.tax_wallet,
        taxPercent: row.tax_percent,
        verifiedAt: row.wallet_verified_at,
      };
    },

    async saveChallenge({ id, purpose, wallet, message, expiresAt }) {
      unwrap(
        await admin
          .from("wallet_challenges")
          .delete()
          .eq("freelancer_id", freelancerId)
          .eq("purpose", purpose)
          .is("used_at", null),
      );
      unwrap(
        await admin.from("wallet_challenges").insert({
          id,
          freelancer_id: freelancerId,
          purpose,
          wallet,
          message,
          expires_at: expiresAt.toISOString(),
        }),
      );
    },

    async findChallenge(id) {
      const row = unwrap(
        await admin
          .from("wallet_challenges")
          .select("id, wallet, message, expires_at, used_at")
          .eq("freelancer_id", freelancerId)
          .eq("id", id)
          .maybeSingle(),
      ) as { id: string; wallet: string; message: string; expires_at: string; used_at: string | null } | null;
      return row
        ? { id: row.id, wallet: row.wallet, message: row.message, expiresAt: new Date(row.expires_at), used: row.used_at !== null }
        : null;
    },

    async link(id) {
      return unwrap(await admin.rpc("link_wallet", { p_challenge: id, p_freelancer: freelancerId })) as
        | "linked"
        | "expired"
        | "same_wallet";
    },
  };
}
