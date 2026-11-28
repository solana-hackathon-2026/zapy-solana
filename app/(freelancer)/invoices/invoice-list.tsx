import Link from "next/link";
import { PageHeader } from "@/components/layout";
import { Amount, Button, ButtonLink, EmptyState, StatusPill, Table } from "@/components/ui";
import { formatDate } from "@/lib/invoices/format";
import type { Invoice } from "@/lib/invoices/types";
import { toDisplayStatus } from "@/lib/ui/invoice-status";

export function InvoiceList({
  invoices,
  today,
  base = "",
  newHref = "/invoices/new",
  detailHref = (id) => `${base}/invoices/${id}`,
}: {
  invoices: Invoice[];
  today: string;
  /** "/demo" in the public demo. */
  base?: "" | "/demo";
  newHref?: string;
  detailHref?: (id: string) => string;
}) {
  const newInvoice =
    base === "/demo" ? <Button disabled>New invoice</Button> : <ButtonLink href={newHref}>New invoice</ButtonLink>;

  if (invoices.length === 0) {
    return (
      <>
        <PageHeader title="Invoices" />
        <EmptyState title="No invoices yet" description="Create your first invoice in EUR." action={newInvoice} />
      </>
    );
  }

  const table = (
    <Table
      caption="Invoices, newest first"
      rows={invoices}
      rowKey={(invoice) => invoice.id}
      columns={[
        {
          key: "number",
          header: "Invoice",
          render: (invoice) => (
            <Link href={detailHref(invoice.id)} className="inline-flex min-h-touch flex-col justify-center">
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

  return (
    <>
      <PageHeader title="Invoices" actions={newInvoice} />
      {table}
    </>
  );
}
