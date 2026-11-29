import type { BadgeTone } from "@/lib/ui/tones";

/** Status values stored in `public.invoices.status`. */
export type StoredInvoiceStatus = "open" | "paid" | "review" | "void";

/** Status values the UI can show. The database has no "draft" yet. */
export type InvoiceStatus = "draft" | "open" | "paid" | "overdue" | "review" | "void";

export const invoiceStatusStyles: Record<InvoiceStatus, { label: string; tone: BadgeTone }> = {
  draft: { label: "Draft", tone: "neutral" },
  open: { label: "Open", tone: "info" },
  paid: { label: "Paid", tone: "success" },
  overdue: { label: "Overdue", tone: "danger" },
  review: { label: "Review", tone: "warning" },
  void: { label: "Void", tone: "neutral" },
};

/**
 * Maps a stored status to the one to show. An open invoice is overdue from the day
 * after its due date. Nothing records that an invoice was sent, so none is shown as sent.
 * Both dates are ISO "YYYY-MM-DD" strings.
 */
export function toDisplayStatus(
  status: StoredInvoiceStatus,
  dueDate: string | null,
  today: string,
): InvoiceStatus {
  if (status !== "open") return status;
  return dueDate !== null && dueDate < today ? "overdue" : "open";
}
