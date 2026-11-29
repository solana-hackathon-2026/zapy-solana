import Link from "next/link";
import { Alert, Amount, ButtonLink, EmptyState, GlassCard, StatusPill, Table } from "@/components/ui";
import type { Dashboard } from "@/lib/dashboard/summary";
import { formatDate } from "@/lib/invoices/format";
import { explorerTxUrl } from "@/lib/solana/explorer";

const STATUSES = ["open", "review", "paid"] as const;

/** The signed-in freelancer's invoices and payments. Null when they could not be loaded. */
export function Activity({ dashboard }: { dashboard: Dashboard | null }) {
  if (!dashboard) {
    return (
      <Alert tone="error" title="Your invoices could not be loaded">
        Reload the page to try again.
      </Alert>
    );
  }
  if (dashboard.invoiceCount === 0) {
    return (
      <EmptyState
        title="No invoices yet"
        description="Create your first invoice in EUR."
        action={<ButtonLink href="/invoices/new">New invoice</ButtonLink>}
      />
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <section aria-labelledby="summary-title" className="flex flex-col gap-3">
        <h2 id="summary-title" className="text-xl font-semibold">
          Invoices
        </h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {STATUSES.map((status) => (
            <li key={status}>
              <GlassCard className="flex h-full flex-col items-start gap-2">
                <StatusPill status={status} />
                <Amount units={dashboard.totals[status].eurCents} currency="EUR" className="text-2xl font-bold" />
                <span className="text-sm text-fg-muted">
                  {dashboard.totals[status].count} {dashboard.totals[status].count === 1 ? "invoice" : "invoices"}
                </span>
              </GlassCard>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="payments-title" className="flex flex-col gap-3">
        <h2 id="payments-title" className="text-xl font-semibold">
          Recent payments
        </h2>
        {dashboard.recent.length === 0 ? (
          <p className="text-fg-muted">No payments recorded yet.</p>
        ) : (
          <Table
            caption="Recent payments, newest first"
            rows={dashboard.recent}
            rowKey={(payment) => payment.signature}
            columns={[
              {
                key: "invoice",
                header: "Invoice",
                render: (payment) => (
                  <Link href={`/invoices/${payment.invoiceId}`} className="inline-flex min-h-touch flex-col justify-center">
                    <span className="font-semibold underline">{payment.invoiceNumber}</span>
                    <span className="text-fg-muted">{payment.clientName}</span>
                  </Link>
                ),
              },
              {
                key: "date",
                header: "Date",
                hideOnMobile: true,
                render: (payment) => formatDate(payment.paidOn),
              },
              {
                key: "status",
                header: "Status",
                render: (payment) => <StatusPill status={payment.status === "confirmed" ? "paid" : "review"} />,
              },
              {
                key: "amount",
                header: "Received",
                align: "end",
                render: (payment) => (
                  <span className="flex flex-col items-end">
                    <Amount units={payment.mainUnits + payment.taxUnits} currency="USDC" />
                    <a
                      className="inline-flex min-h-touch items-center underline"
                      href={explorerTxUrl(payment.signature)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View transaction
                    </a>
                  </span>
                ),
              },
            ]}
          />
        )}
      </section>
    </div>
  );
}
