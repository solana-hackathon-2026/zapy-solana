import { connection } from "next/server";
import { InvoiceList } from "@/app/(freelancer)/invoices/invoice-list";
import { todayIso } from "@/lib/invoices/format";
import { listInvoices } from "@/lib/invoices/sample";

export default async function Page() {
  // "Overdue" depends on today, so the page is rendered on each request.
  await connection();

  return <InvoiceList invoices={await listInvoices()} today={todayIso()} base="/demo" />;
}
