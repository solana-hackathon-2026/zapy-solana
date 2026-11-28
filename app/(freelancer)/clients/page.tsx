import { PageHeader } from "@/components/layout";
import { EmptyState } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHeader title="Clients" />
      <EmptyState title="Not built yet" description="Your clients will appear here." />
    </>
  );
}
