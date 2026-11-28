import { PageHeader } from "@/components/layout";
import { EmptyState } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHeader title="Invoices" />
      <EmptyState title="Not built yet" description="Your invoices will appear here." />
    </>
  );
}
