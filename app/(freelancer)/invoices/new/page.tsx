import { PageHeader } from "@/components/layout";
import { ButtonLink } from "@/components/ui";
import { listClients, listInvoices } from "@/lib/invoices/sample";
import { SampleNotice } from "../sample-notice";
import { InvoiceForm } from "./invoice-form";

export default async function Page() {
  const [clients, invoices] = await Promise.all([listClients(), listInvoices()]);

  return (
    <>
      <PageHeader
        title="New invoice"
        actions={
          <ButtonLink href="/invoices" variant="secondary">
            Cancel
          </ButtonLink>
        }
      />
      <SampleNotice />
      <InvoiceForm clients={clients} usedNumbers={invoices.map((invoice) => invoice.number)} />
    </>
  );
}
