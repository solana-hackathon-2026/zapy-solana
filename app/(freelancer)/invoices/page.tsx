import { connection } from "next/server";
import { PageHeader } from "@/components/layout";
import { ButtonLink } from "@/components/ui";
import { todayIso } from "@/lib/invoices/format";
import { listInvoices } from "@/lib/invoices/sample";
import { InvoiceList } from "./invoice-list";
import { SampleNotice } from "./sample-notice";

export default async function Page() {
  // "Overdue" depends on today, so the page is rendered on each request.
  await connection();
  const invoices = await listInvoices();

  return (
    <>
      <PageHeader title="Invoices" actions={<ButtonLink href="/invoices/new">New invoice</ButtonLink>} />
      <SampleNotice />
      <InvoiceList invoices={invoices} today={todayIso()} />
    </>
  );
}
