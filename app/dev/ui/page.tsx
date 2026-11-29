import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout";
import {
  Alert,
  Amount,
  Badge,
  Button,
  ButtonLink,
  EmptyState,
  GlassCard,
  Select,
  Skeleton,
  StatusPill,
  Table,
  TextField,
} from "@/components/ui";
import { invoiceStatusStyles, type InvoiceStatus } from "@/lib/ui/invoice-status";

export const metadata: Metadata = { title: "UI gallery - Zapy", robots: { index: false } };

const variants = ["primary", "secondary", "ghost", "danger"] as const;
const statuses = Object.keys(invoiceStatusStyles) as InvoiceStatus[];

const rows: Array<{ id: string; client: string; cents: bigint; status: InvoiceStatus }> = [
  { id: "INV-001", client: "Example Studio", cents: 123_450n, status: "paid" },
  { id: "INV-002", client: "Sample Labs", cents: 80_000n, status: "overdue" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Every component and state, for the team to look at and copy. Development only. */
export default function UiGalleryPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 p-4 md:p-8">
      <PageHeader
        title="UI gallery"
        description="Switch your system appearance to see the light and dark themes."
        actions={
          <ButtonLink href="/dashboard" variant="secondary">
            Open the panel
          </ButtonLink>
        }
      />

      <Section title="GlassCard">
        <div className="grid gap-3 md:grid-cols-2">
          <GlassCard>
            <p>Default card</p>
            <p className="text-fg-muted">Secondary text on glass.</p>
          </GlassCard>
          <GlassCard tone="tax">
            <p className="font-semibold text-tax">Tax card</p>
            <p className="text-fg-muted">Cyan is reserved for the tax folder.</p>
          </GlassCard>
        </div>
      </Section>

      <Section title="Button">
        <GlassCard className="flex flex-col gap-4">
          {(["md", "lg"] as const).map((size) => (
            <div key={size} className="flex flex-wrap gap-2">
              {variants.map((variant) => (
                <Button key={variant} variant={variant} size={size}>
                  {variant} {size}
                </Button>
              ))}
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button loading>Saving</Button>
            <Button disabled>Disabled</Button>
            <Button variant="secondary" disabled>
              Disabled
            </Button>
            <ButtonLink href="/invoices" variant="secondary">
              Link button
            </ButtonLink>
          </div>
        </GlassCard>
      </Section>

      <Section title="TextField and Select">
        <GlassCard className="grid gap-4 md:grid-cols-2">
          <TextField label="Client name" placeholder="Example Studio" hint="As it appears on the invoice." />
          <TextField label="Amount" suffix="EUR" inputMode="decimal" defaultValue="1200.00" />
          <TextField label="Website" prefix="https://" />
          <TextField label="Email" type="email" defaultValue="client@" error="Enter a valid email address." />
          <TextField label="Disabled" disabled defaultValue="Read only for now" />
          <Select
            label="Country"
            placeholder="Choose a country"
            options={[
              { value: "ES", label: "Spain" },
              { value: "MX", label: "Mexico" },
            ]}
          />
          <Select
            label="Currency"
            error="Choose a currency."
            placeholder="Choose one"
            options={[{ value: "EUR", label: "EUR" }]}
          />
        </GlassCard>
      </Section>

      <Section title="Badge and StatusPill">
        <GlassCard className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {statuses.map((status) => (
              <StatusPill key={status} status={status} />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge>Neutral</Badge>
            <Badge tone="tax">Tax</Badge>
          </div>
        </GlassCard>
      </Section>

      <Section title="Amount">
        <GlassCard className="flex flex-col gap-1 text-2xl">
          <Amount units={123_450n} currency="EUR" />
          <Amount units={2_499_900n} currency="MXN" />
          <Amount units={1_234_567_890n} currency="USDC" />
        </GlassCard>
      </Section>

      <Section title="Table">
        <Table
          caption="Example invoices"
          rows={rows}
          rowKey={(row) => row.id}
          columns={[
            { key: "id", header: "Number", render: (row) => row.id },
            { key: "client", header: "Client", hideOnMobile: true, render: (row) => row.client },
            { key: "status", header: "Status", render: (row) => <StatusPill status={row.status} /> },
            {
              key: "amount",
              header: "Amount",
              align: "end",
              render: (row) => <Amount units={row.cents} currency="EUR" />,
            },
          ]}
        />
      </Section>

      <Section title="Alert">
        <Alert title="Devnet only">Payments use test USDC.</Alert>
        <Alert tone="success">Invoice saved.</Alert>
        <Alert tone="warning">The exchange rate is simulated.</Alert>
        <Alert tone="error" title="Payment not verified">
          Try again in a few seconds.
        </Alert>
      </Section>

      <Section title="EmptyState">
        <EmptyState
          headingLevel={3}
          title="No invoices yet"
          description="Create your first invoice to get paid in USDC."
          action={<Button>Create invoice</Button>}
        />
      </Section>

      <Section title="Skeleton">
        <GlassCard>
          <div role="status" className="flex flex-col gap-3">
            <span className="sr-only">Loading example</span>
            <div className="flex items-center gap-3">
              <Skeleton shape="circle" />
              <Skeleton className="max-w-48" />
            </div>
            <Skeleton shape="block" />
          </div>
        </GlassCard>
      </Section>
    </main>
  );
}
