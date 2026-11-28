import { PageHeader } from "@/components/layout";
import {
  Alert,
  Badge,
  EmptyState,
  GlassCard,
  Table,
  type TableColumn,
} from "@/components/ui";
import { toCsv } from "@/lib/tax/csv";
import Link from "next/link";
import { taxTotals, type TaxPayment } from "@/lib/tax/demo";
import {
  csvFileName,
  parseQuarter,
  quarterKey,
  quarterLabel,
  recentQuarters,
  type Quarter,
} from "@/lib/tax/quarter";
import { TAX_COUNTRIES, TAX_SCENARIOS, taxScenario } from "@/lib/tax/scenarios";
import { formatAmount } from "@/lib/ui/format-amount";

type SearchParams = Promise<{ country?: string; quarter?: string }>;

// The tax folder: what each payment set aside in the tax wallet, one quarter at a time.
// The panel reads the signed-in freelancer's confirmed payments; the demo uses sample data.
type TaxFolderProps = {
  searchParams: SearchParams;
  demo: boolean;
  /** Loads the payments of a quarter: the session's own (panel) or sample data (demo). */
  load: (quarter: Quarter, taxPercent: number) => Promise<TaxPayment[]>;
  now?: Date;
};

export async function TaxFolder({
  searchParams,
  demo,
  load,
  now = new Date(),
}: TaxFolderProps) {
  const params = await searchParams;
  const scenario = taxScenario(params.country);
  const quarter = parseQuarter(params.quarter, now);
  // A failed load shows an error state instead of crashing the page or offering an empty CSV.
  let payments: TaxPayment[] = [];
  let failed = false;
  try {
    payments = await load(quarter, scenario.setAsidePercent);
  } catch (error) {
    console.error("Tax folder: could not load payments", error);
    failed = true;
  }
  const DEMO_TAX_PERCENT = scenario.setAsidePercent;
  const totals = taxTotals(payments);
  let csv: string | null = null;
  if (!failed && payments.length > 0) {
    try {
      csv = `data:text/csv;charset=utf-8,${encodeURIComponent(toCsv(payments))}`;
    } catch (error) {
      console.error("Tax folder: could not build the CSV", error);
      failed = true;
    }
  }
  const link = (next: { country?: string; quarter?: string }) =>
    `?${new URLSearchParams({ country: scenario.country, quarter: quarterKey(quarter), ...next })}`;

  const columns: TableColumn<TaxPayment>[] = [
    {
      key: "invoice",
      header: "Invoice",
      render: (p) => (
        <span className="flex flex-col">
          <span className="font-semibold">{p.invoice}</span>
          <span className="text-xs text-fg-muted">{p.client}</span>
        </span>
      ),
    },
    {
      key: "date",
      header: "Paid",
      render: (p) => p.paidAt,
      hideOnMobile: true,
    },
    {
      key: "eur",
      header: "Invoice (EUR)",
      render: (p) => formatAmount(p.eurCents, "EUR"),
      align: "end",
      hideOnMobile: true,
    },
    {
      key: "usdc",
      header: "Received",
      render: (p) => formatAmount(p.usdcUnits, "USDC"),
      align: "end",
    },
    {
      key: "tax",
      header: demo ? `Tax ${DEMO_TAX_PERCENT}%` : "Tax",
      render: (p) => (
        <span className="font-semibold text-tax">
          {formatAmount(p.taxUnits, "USDC")}
        </span>
      ),
      align: "end",
    },
    {
      key: "kept",
      header: "To you",
      render: (p) => formatAmount(p.mainUnits, "USDC"),
      align: "end",
      hideOnMobile: true,
    },
  ];

  const keptShare =
    totals.received > 0n
      ? Number((totals.kept * 1000n) / totals.received) / 10
      : 100;

  return (
    <>
      <PageHeader
        title="Tax folder"
        description="Every payment splits in one Solana transaction: your share to your wallet, the tax share to your tax wallet."
        actions={
          csv && (
            <a
              href={csv}
              download={csvFileName(quarter)}
              className="inline-flex min-h-touch items-center rounded-full border border-control-line bg-control px-4 py-2 text-sm font-semibold hover:bg-hover"
            >
              ⬇ {quarterLabel(quarter)} CSV for your accountant
            </a>
          )
        }
      />

      <Alert tone="info" title="A summary for your accountant">
        This is not a tax return and not tax advice. Zapy lists what each
        payment set aside so your accountant can file it.
      </Alert>

      <GlassCard
        tone="tax"
        as="section"
        aria-labelledby="folder-title"
        className="flex flex-col gap-5 overflow-hidden"
      >
        {/* Folder tab in the logo gradient. */}
        <div
          aria-hidden
          className="absolute top-0 left-6 h-2 w-28 rounded-b-full bg-linear-to-br from-brand-from to-brand-to"
        />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
              Set aside for taxes
            </p>
            <h2 id="folder-title" className="text-4xl font-bold text-tax">
              {formatAmount(totals.tax, "USDC")}
            </h2>
            <p className="text-sm text-fg-muted">
              {quarterLabel(quarter)} · from {payments.length} payments
              {demo && ` · ${DEMO_TAX_PERCENT}% of every invoice`}
            </p>
          </div>
          {demo && <Badge tone="warning">Example data</Badge>}
        </div>

        <nav aria-label="Quarter" className="flex flex-wrap gap-2">
          {recentQuarters(now).map((q) => (
            <Link
              key={quarterKey(q)}
              href={link({ quarter: quarterKey(q) })}
              aria-current={
                quarterKey(q) === quarterKey(quarter) ? "page" : undefined
              }
              className={`inline-flex min-h-touch items-center rounded-full border px-3 text-sm font-semibold ${
                quarterKey(q) === quarterKey(quarter)
                  ? "border-tax bg-control text-tax"
                  : "border-control-line hover:bg-hover"
              }`}
            >
              {quarterLabel(q)}
            </Link>
          ))}
        </nav>

        {/* Split bar: your share in the button gradient, the tax share in turquoise. */}
        <div className="flex flex-col gap-2">
          <div
            className="flex h-4 overflow-hidden rounded-full bg-control"
            role="img"
            aria-label={`${keptShare}% to you, ${(100 - keptShare).toFixed(1)}% to taxes`}
          >
            <div
              className="bg-linear-to-br from-accent-from to-brand-to"
              style={{ width: `${keptShare}%` }}
            />
            <div className="flex-1 bg-tax" />
          </div>
          <div className="flex flex-wrap justify-between gap-2 text-sm">
            <span>
              To you <strong>{formatAmount(totals.kept, "USDC")}</strong>
            </span>
            <span>
              Received <strong>{formatAmount(totals.received, "USDC")}</strong>
            </span>
            <span className="text-tax">
              Tax wallet <strong>{formatAmount(totals.tax, "USDC")}</strong>
            </span>
          </div>
        </div>
      </GlassCard>

      {/* Example scenarios: how much to set aside as a freelancer in each country. */}
      <GlassCard
        as="section"
        aria-labelledby="scenario-title"
        className="flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="scenario-title" className="text-xl font-semibold">
            {scenario.flag} {scenario.name}: {scenario.profile}
          </h2>
          <nav aria-label="Example country" className="flex gap-2">
            {TAX_COUNTRIES.map((code) => (
              <Link
                key={code}
                href={link({ country: code })}
                aria-current={code === scenario.country ? "page" : undefined}
                className={`inline-flex min-h-touch items-center rounded-full border px-3 text-sm font-semibold ${
                  code === scenario.country
                    ? "border-tax bg-control text-tax"
                    : "border-control-line hover:bg-hover"
                }`}
              >
                {TAX_SCENARIOS[code].flag} {code}
              </Link>
            ))}
          </nav>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {scenario.covers.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className="text-sm text-fg-muted">
          {scenario.deadlines}. Zapy sets aside{" "}
          <strong>{scenario.setAsidePercent}%</strong> of every payment for this
          example. Simplified, not tax advice: check the rate with your
          accountant.
        </p>
      </GlassCard>

      <section aria-labelledby="payments-title" className="flex flex-col gap-3">
        <h2 id="payments-title" className="text-xl font-semibold">
          Tax set aside per payment
        </h2>
        {failed ? (
          <Alert tone="error" title={`Could not load ${quarterLabel(quarter)}`}>
            Your payments did not load, so there is no CSV to download yet.
            Refresh the page to try again.
          </Alert>
        ) : payments.length > 0 ? (
          <Table
            caption="Tax set aside per payment"
            columns={columns}
            rows={payments}
            rowKey={(p) => p.signature}
          />
        ) : (
          <EmptyState
            title={`No payments in ${quarterLabel(quarter)}`}
            description="Paid invoices show up here with the tax share each one set aside. Pick another quarter above to see earlier payments."
          />
        )}
        <p className="text-xs text-fg-muted">
          Not a tax return or tax advice. Quarters run in UTC. Devnet only, with
          a simulated exchange rate.
        </p>
      </section>
    </>
  );
}
