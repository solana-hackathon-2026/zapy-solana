import { notFound } from "next/navigation";
import { connection } from "next/server";
import { checkoutStore } from "@/lib/checkout/data";
import { panelPayment } from "@/lib/checkout/panel";
import { getInvoice } from "@/lib/invoices/data";
import { getBaseUrl } from "@/lib/url";
import { InvoiceDetail } from "../invoice-detail";

export default async function Page({ params }: PageProps<"/invoices/[id]">) {
  await connection();
  const { id } = await params;
  // Read with the session first: it proves the invoice is the signed-in freelancer's.
  const invoice = await getInvoice(id);
  if (!invoice) notFound();
  const payment = await panelPayment(checkoutStore, invoice);
  const url = new URL(invoice.paymentPath, await getBaseUrl()).toString();

  return <InvoiceDetail invoice={{ ...invoice, status: payment.status }} payment={{ ...payment, url }} />;
}
