import { connection } from "next/server";
import { listInvoices } from "@/lib/invoices/data";
import { todayIso } from "@/lib/invoices/format";
import { InvoiceList } from "./invoice-list";

export default async function Page() {
  // "Overdue" depends on today, so the page is rendered on each request.
  await connection();
  const invoices = await listInvoices();

  return <InvoiceList invoices={invoices} today={todayIso()} />;
}
