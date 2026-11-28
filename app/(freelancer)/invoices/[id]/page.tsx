import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getInvoice } from "@/lib/invoices/sample";
import { InvoiceDetail } from "../invoice-detail";
import { SampleNotice } from "../sample-notice";

export default async function Page({ params }: PageProps<"/invoices/[id]">) {
  await connection();
  const { id } = await params;
  const invoice = await getInvoice(id);
  if (!invoice) notFound();

  return <InvoiceDetail invoice={invoice} notice={<SampleNotice />} />;
}
