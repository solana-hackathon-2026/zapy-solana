import { PageHeader } from "@/components/layout";
import { EmptyState } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHeader title="Settings" />
      <EmptyState title="Not built yet" description="Your wallets and tax share will appear here." />
    </>
  );
}
