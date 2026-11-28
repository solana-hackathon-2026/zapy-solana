import Link from "next/link";
import { Amount, ButtonLink, EmptyState, StatusPill, Table } from "@/components/ui";
import { formatDate } from "@/lib/invoices/format";
import type { Invoice } from "@/lib/invoices/types";
import { toDisplayStatus } from "@/lib/ui/invoice-status";

export function InvoiceList({
  invoices,
  today,
  base = "",
}: {
  invoices: Invoice[];
  today: string;
  /** "/demo" in the public demo. */
  base?: "" | "/demo";
}) {
  if (invoices.length === 0) {
    return (
      <EmptyState
        title="No invoices yet"
        description="Create your first invoice and send its payment link to your client."
        action={<ButtonLink href="/invoices/new">New invoice</ButtonLink>}
      />
    );
  }

  return (
    <Table
      caption="Invoices, newest first"
      rows={invoices}
      rowKey={(invoice) => invoice.id}
      columns={[
        {
          key: "number",
          header: "Invoice",
          render: (invoice) => (
            <Link href={`${base}/invoices/${invoice.id}`} className="inline-flex min-h-touch flex-col justify-center">
              <span className="font-semibold underline">{invoice.number}</span>
              <span className="text-fg-muted">{invoice.clientName}</span>
            </Link>
          ),
        },
        {
          key: "due",
          header: "Due",
          hideOnMobile: true,
          render: (invoice) => (invoice.dueDate ? formatDate(invoice.dueDate) : "No due date"),
        },
        {
          key: "status",
          header: "Status",
          render: (invoice) => <StatusPill status={toDisplayStatus(invoice.status, invoice.dueDate, today)} />,
        },
        {
          key: "amount",
          header: "Amount",
          align: "end",
          render: (invoice) => <Amount units={invoice.amountEurCents} currency="EUR" />,
        },
      ]}
    />
  );
}
