import { PageHeader } from "@/components/layout";
import { Badge, GlassCard, Table, type TableColumn } from "@/components/ui";
import { toCsv } from "@/lib/tax/csv";
import Link from "next/link";
import { demoTaxPayments, taxTotals, type TaxPayment } from "@/lib/tax/demo";
import { TAX_COUNTRIES, TAX_SCENARIOS, taxScenario } from "@/lib/tax/scenarios";
import { formatAmount } from "@/lib/ui/format-amount";

// The tax folder: what each payment set aside in the tax wallet. Example data until #8.
export default async function Page({ searchParams }: { searchParams: Promise<{ country?: string }> }) {
  const scenario = taxScenario((await searchParams).country);
  const DEMO_TAX_PERCENT = scenario.setAsidePercent;
  const payments = demoTaxPayments(DEMO_TAX_PERCENT);
  const totals = taxTotals(payments);
  const csv = `data:text/csv;charset=utf-8,${encodeURIComponent(toCsv(payments))}`;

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
    { key: "date", header: "Paid", render: (p) => p.paidAt, hideOnMobile: true },
    { key: "eur", header: "Invoice (EUR)", render: (p) => formatAmount(p.eurCents, "EUR"), align: "end", hideOnMobile: true },
    { key: "usdc", header: "Received", render: (p) => formatAmount(p.usdcUnits, "USDC"), align: "end" },
    {
      key: "tax",
      header: `Tax ${DEMO_TAX_PERCENT}%`,
      render: (p) => <span className="font-semibold text-tax">{formatAmount(p.taxUnits, "USDC")}</span>,
      align: "end",
    },
    { key: "kept", header: "To you", render: (p) => formatAmount(p.mainUnits, "USDC"), align: "end", hideOnMobile: true },
  ];

  const keptShare = Number((totals.kept * 1000n) / totals.received) / 10;

  return (
    <>
      <PageHeader
        title="Tax folder"
        description="Every payment splits in one Solana transaction: your share to your wallet, the tax share to your tax wallet."
        actions={
          <a
            href={csv}
            download="zapy-tax-folder.csv"
            className="inline-flex min-h-touch items-center rounded-full border border-control-line bg-control px-4 py-2 text-sm font-semibold hover:bg-hover"
          >
            ⬇ Download CSV for your accountant
          </a>
        }
      />

      <GlassCard tone="tax" as="section" aria-labelledby="folder-title" className="flex flex-col gap-5 overflow-hidden">
        {/* Folder tab in the logo gradient. */}
        <div
          aria-hidden
          className="absolute top-0 left-6 h-2 w-28 rounded-b-full bg-linear-to-br from-brand-from to-brand-to"
        />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">Set aside for taxes</p>
            <h2 id="folder-title" className="text-4xl font-bold text-tax">
              {formatAmount(totals.tax, "USDC")}
            </h2>
            <p className="text-sm text-fg-muted">
              from {payments.length} payments · {DEMO_TAX_PERCENT}% of every invoice
            </p>
          </div>
          <Badge tone="warning">Example data</Badge>
        </div>

        {/* Split bar: your share in the button gradient, the tax share in turquoise. */}
        <div className="flex flex-col gap-2">
          <div className="flex h-4 overflow-hidden rounded-full bg-control" role="img" aria-label={`${keptShare}% to you, ${(100 - keptShare).toFixed(1)}% to taxes`}>
            <div className="bg-linear-to-br from-accent-from to-brand-to" style={{ width: `${keptShare}%` }} />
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
      <GlassCard as="section" aria-labelledby="scenario-title" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="scenario-title" className="text-xl font-semibold">
            {scenario.flag} {scenario.name}: {scenario.profile}
          </h2>
          <nav aria-label="Example country" className="flex gap-2">
            {TAX_COUNTRIES.map((code) => (
              <Link
                key={code}
                href={`?country=${code}`}
                aria-current={code === scenario.country ? "page" : undefined}
                className={`inline-flex min-h-touch items-center rounded-full border px-3 text-sm font-semibold ${
                  code === scenario.country ? "border-tax bg-control text-tax" : "border-control-line hover:bg-hover"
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
          {scenario.deadlines}. Zapy sets aside <strong>{scenario.setAsidePercent}%</strong> of every payment for this
          example. Simplified, not tax advice: check the rate with your accountant.
        </p>
      </GlassCard>

      <section aria-labelledby="payments-title" className="flex flex-col gap-3">
        <h2 id="payments-title" className="text-xl font-semibold">
          Tax set aside per payment
        </h2>
        <Table caption="Tax set aside per payment" columns={columns} rows={payments} rowKey={(p) => p.invoice} />
        <p className="text-xs text-fg-muted">
          A summary for your accountant, not tax advice. Fixed demo rate 1 EUR = 1.10 USDC on devnet.
        </p>
      </section>
    </>
  );
}
