import { ButtonLink, EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <EmptyState
      title="Invoice not found"
      description="It may have been removed, or the link is wrong."
      action={<ButtonLink href="/invoices">All invoices</ButtonLink>}
    />
  );
}
