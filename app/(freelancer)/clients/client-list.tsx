import { PageHeader } from "@/components/layout";
import { ButtonLink, EmptyState, Table } from "@/components/ui";
import { countryName, languageName } from "@/lib/clients/options";
import type { Client } from "@/lib/clients/schema";

export function ClientList({ clients, newHref }: { clients: Client[]; newHref: string }) {
  const newClient = <ButtonLink href={newHref}>New client</ButtonLink>;

  return (
    <>
      <PageHeader title="Clients" actions={clients.length > 0 ? newClient : undefined} />
      {clients.length === 0 ? (
        <EmptyState
          title="No clients yet"
          description="Add a client to make out your first invoice."
          action={newClient}
        />
      ) : (
        <Table
          caption="Your clients"
          rows={clients}
          rowKey={(client) => client.id}
          columns={[
            {
              key: "name",
              header: "Client",
              render: (client) => (
                <>
                  <span className="font-semibold break-words">{client.name}</span>
                  {client.legalName && <span className="block text-fg-muted">{client.legalName}</span>}
                </>
              ),
            },
            { key: "country", header: "Country", render: (client) => countryName(client.country) },
            {
              key: "language",
              header: "Language",
              render: (client) => languageName(client.language),
              hideOnMobile: true,
            },
            {
              key: "email",
              header: "Email",
              render: (client) => client.email ?? <span className="text-fg-muted">Not set</span>,
              hideOnMobile: true,
            },
          ]}
        />
      )}
    </>
  );
}
