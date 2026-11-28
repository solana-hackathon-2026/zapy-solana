import type { StoredInvoiceStatus } from "@/lib/ui/invoice-status";

/** The fields of `public.invoices` the screens show, with the client's name. */
export type Invoice = {
  id: string;
  number: string;
  clientName: string;
  description: string;
  amountEurCents: bigint;
  status: StoredInvoiceStatus;
  /** ISO "YYYY-MM-DD". */
  dueDate: string | null;
  createdAt: string;
};

export type ClientOption = { id: string; name: string };
