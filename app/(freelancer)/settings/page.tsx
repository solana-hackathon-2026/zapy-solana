import { PageHeader } from "@/components/layout";
import { Button } from "@/components/ui";
import { getSettings } from "@/lib/settings/data";
import { confirmWalletAction, requestWalletChallengeAction, saveDisplayNameAction, saveTaxPercentAction } from "./actions";
import { ProfileForm } from "./profile-form";
import { WalletCard } from "./wallet-card";

export default async function Page() {
  const settings = await getSettings();
  const actions = { request: requestWalletChallengeAction, confirm: confirmWalletAction };

  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <WalletCard purpose="payout" wallet={settings.payoutWallet} actions={actions} />
        <WalletCard purpose="tax" wallet={settings.taxWallet} actions={actions} />
      </div>
      <ProfileForm
        displayName={settings.displayName}
        taxPercent={settings.taxPercent}
        saveName={saveDisplayNameAction}
        saveTaxPercent={saveTaxPercentAction}
      />
      <form action="/api/auth/sign-out" method="post">
        <Button type="submit" variant="secondary">
          Sign out
        </Button>
      </form>
    </>
  );
}
