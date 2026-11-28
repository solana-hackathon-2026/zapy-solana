import { PageHeader } from "@/components/layout";
import { Amount, ButtonLink, GlassCard, StatusPill } from "@/components/ui";
import { formatDate, todayIso } from "@/lib/invoices/format";
import type { Invoice } from "@/lib/invoices/types";
import { toDisplayStatus } from "@/lib/ui/invoice-status";
import { getBaseUrl } from "@/lib/url";
import { CopyLink } from "../dashboard/copy-link";
import { PaymentSection, type PaymentInfo } from "./payment-section";

/** One invoice, shared by the panel and the public demo (`base` "/demo"). */
export async function InvoiceDetail({
  invoice,
  base = "",
  listHref = `${base}/invoices`,
  payment,
}: {
  invoice: Invoice;
  base?: "" | "/demo";
  listHref?: string;
  /** The stored invoice's payment. The demo has none. */
  payment?: PaymentInfo;
}) {
  // Only the public demo shows the demo payment: a real invoice must not offer a link that
  // charges another amount.
  const demoPayUrl = base === "/demo" ? new URL("/pay/demo", await getBaseUrl()).toString() : null;
  const details = [
    { label: "Client", value: invoice.clientName },
    { label: "Description", value: invoice.description },
    { label: "Created", value: formatDate(invoice.createdAt) },
    { label: "Due", value: invoice.dueDate ? formatDate(invoice.dueDate) : "No due date" },
  ];

  return (
    <>
      <PageHeader
        title={`Invoice ${invoice.number}`}
        actions={
          <ButtonLink href={listHref} variant="secondary">
            All invoices
          </ButtonLink>
        }
      />
      <GlassCard as="section" aria-label="Invoice details" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Amount units={invoice.amountEurCents} currency="EUR" className="text-3xl font-bold" />
          <StatusPill status={toDisplayStatus(invoice.status, invoice.dueDate, todayIso())} />
        </div>
        <dl className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
          {details.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-sm text-fg-muted">{label}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </GlassCard>

      {payment && <PaymentSection {...payment} />}
      {demoPayUrl && (
        <GlassCard as="section" aria-labelledby="link-title" className="flex flex-col gap-3">
          <h2 id="link-title" className="text-xl font-semibold">
            Payment link
          </h2>
          {invoice.status !== "open" ? (
            <p className="text-fg-muted">Only open invoices have a payment link.</p>
          ) : (
            <>
              <p className="text-sm text-fg-muted">
                This is the devnet demo link and charges 1.00 EUR, not the amount above. A link for each invoice
                is not built yet.
              </p>
              <CopyLink url={demoPayUrl} />
            </>
          )}
        </GlassCard>
      )}
    </>
  );
}
