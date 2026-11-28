import { PageHeader } from "@/components/layout";
import { EmptyState } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHeader title="Taxes" />
      <EmptyState tone="tax" title="Not built yet" description="Your tax folder will appear here." />
    </>
  );
}
