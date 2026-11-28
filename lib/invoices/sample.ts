import type { ClientOption, Invoice } from "./types";

// Sample data for the invoice screens. TODO (#8): replace these functions with database reads.
// Nothing outside this file knows the data is made up, apart from the notices in the screens.

const CLIENTS: ClientOption[] = [
  { id: "example-studio", name: "Example Studio" },
  { id: "sample-labs", name: "Sample Labs" },
  { id: "placeholder-gmbh", name: "Placeholder GmbH" },
];

const INVOICES: Invoice[] = [
  {
    id: "sample-4",
    number: "2026-004",
    clientName: "Placeholder GmbH",
    description: "Landing page design",
    amountEurCents: 120_000n,
    status: "open",
    dueDate: "2026-12-15",
    createdAt: "2026-11-26",
  },
  {
    id: "sample-3",
    number: "2026-003",
    clientName: "Sample Labs",
    description: "API integration, 20 hours",
    amountEurCents: 80_000n,
    status: "open",
    dueDate: "2026-11-20",
    createdAt: "2026-11-05",
  },
  {
    id: "sample-2",
    number: "2026-002",
    clientName: "Example Studio",
    description: "Translation of the product catalogue",
    amountEurCents: 43_550n,
    status: "review",
    dueDate: "2026-11-30",
    createdAt: "2026-11-02",
  },
  {
    id: "sample-1",
    number: "2026-001",
    clientName: "Example Studio",
    description: "Brand guidelines",
    amountEurCents: 123_450n,
    status: "paid",
    dueDate: "2026-10-31",
    createdAt: "2026-10-12",
  },
];

/** Newest first. */
export async function listInvoices(): Promise<Invoice[]> {
  return INVOICES;
}

export async function getInvoice(id: string): Promise<Invoice | null> {
  return INVOICES.find((invoice) => invoice.id === id) ?? null;
}

export async function listClients(): Promise<ClientOption[]> {
  return CLIENTS;
}
