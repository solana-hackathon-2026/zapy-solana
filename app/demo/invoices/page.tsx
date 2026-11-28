import { connection } from "next/server";
import { InvoiceList } from "@/app/(freelancer)/invoices/invoice-list";
import { PageHeader } from "@/components/layout";
import { Button } from "@/components/ui";
import { todayIso } from "@/lib/invoices/format";
import { listInvoices } from "@/lib/invoices/sample";

export default async function Page() {
  // "Overdue" depends on today, so the page is rendered on each request.
  await connection();

  return (
    <>
      <PageHeader title="Invoices" actions={<Button disabled>New invoice</Button>} />
      <InvoiceList invoices={await listInvoices()} today={todayIso()} base="/demo" />
    </>
  );
}
