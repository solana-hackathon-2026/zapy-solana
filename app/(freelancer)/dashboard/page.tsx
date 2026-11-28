import { PageHeader } from "@/components/layout";
import { EmptyState } from "@/components/ui";

export default function Page() {
  return (
    <>
      <PageHeader title="Home" />
      <EmptyState title="Not built yet" description="Your overview will appear here." />
    </>
  );
}
