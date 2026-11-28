import { notFound } from "next/navigation";
import { connection } from "next/server";
import { InvoiceDetail } from "@/app/(freelancer)/invoices/invoice-detail";
import { getInvoice } from "@/lib/invoices/sample";

export default async function Page({ params }: PageProps<"/demo/invoices/[id]">) {
  await connection();
  const { id } = await params;
  const invoice = await getInvoice(id);
  if (!invoice) notFound();

  return <InvoiceDetail invoice={invoice} base="/demo" />;
}
