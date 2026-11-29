import { PageHeader } from "@/components/layout";
import { ButtonLink, EmptyState } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHeader title="Settings" />
      <EmptyState
        title="Available after signing in"
        description="Wallets and tax share belong to your own account. These screens are not built yet."
        action={<ButtonLink href="/login">Log in</ButtonLink>}
      />
    </>
  );
}
