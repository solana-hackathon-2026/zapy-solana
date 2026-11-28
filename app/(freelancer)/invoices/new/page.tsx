import { PageHeader } from "@/components/layout";
import { ButtonLink } from "@/components/ui";
import { listClients } from "@/lib/clients/data";
import { listInvoices } from "@/lib/invoices/data";
import { createInvoiceAction } from "../actions";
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
      <InvoiceForm
        // The browser gets only what the selector shows, not the clients' contact details.
        clients={clients.map(({ id, name }) => ({ id, name }))}
        usedNumbers={invoices.map((invoice) => invoice.number)}
        create={createInvoiceAction}
        detailPrefix="/invoices/"
        newClientHref="/clients/new"
      />
    </>
  );
}
