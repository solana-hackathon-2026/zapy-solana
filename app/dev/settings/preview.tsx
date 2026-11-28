"use client";

import { useState } from "react";
import { ProfileForm } from "@/app/(freelancer)/settings/profile-form";
import { WalletCard } from "@/app/(freelancer)/settings/wallet-card";

/** Nothing is saved and nothing leaves the browser: the wallet signs a sample message. */
export function SettingsPreview() {
  const [wallets, setWallets] = useState<{ payout: string | null; tax: string | null }>({ payout: null, tax: null });
  const save = async () => ({ ok: true });

  const actions = (purpose: "payout" | "tax") => {
    let pending = "";
    return {
      request: async ({ wallet }: { wallet: string }) => {
        if (wallet === wallets[purpose === "payout" ? "tax" : "payout"]) {
          return { ok: false as const, code: "SAME_WALLET" };
        }
        pending = wallet;
        return { ok: true as const, challengeId: "sample", message: "Zapy preview. Nothing is saved." };
      },
      confirm: async () => {
        setWallets((current) => ({ ...current, [purpose]: pending }));
        return { ok: true as const };
      },
    };
  };

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-4 p-4">
      <h1 className="text-2xl font-bold">Settings preview (nothing is saved)</h1>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <WalletCard purpose="payout" wallet={wallets.payout} actions={actions("payout")} />
        <WalletCard purpose="tax" wallet={wallets.tax} actions={actions("tax")} />
      </div>
      <ProfileForm displayName="Sample Freelancer" taxPercent={20} saveName={save} saveTaxPercent={save} />
    </main>
  );
}
