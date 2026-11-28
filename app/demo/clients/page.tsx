import { PageHeader } from "@/components/layout";
import { Button, Table } from "@/components/ui";
import { listClients } from "@/lib/invoices/sample";

export default async function Page() {
  return (
    <>
      <PageHeader
        title="Clients"
        description="A sample of the list. Sign in to add your own clients."
        actions={<Button disabled>New client</Button>}
      />
      <Table
        caption="Sample clients"
        rows={await listClients()}
        rowKey={(client) => client.id}
        columns={[{ key: "name", header: "Client", render: (client) => client.name }]}
      />
    </>
  );
}
