import QRCode from "qrcode";
import { ZapyMark } from "@/components/brand";
import { PageHeader } from "@/components/layout";
import { Badge, Button, ButtonLink, GlassCard } from "@/components/ui";
import type { Dashboard } from "@/lib/dashboard/summary";
import { demoInvoiceAmounts, DEMO_LABEL } from "@/lib/payments";
import { DEMO_CONVERSATIONS, lastMessage, unheardReplies } from "@/lib/reminders/inbox-demo";
import { cx } from "@/lib/ui/cx";
import { formatAmount } from "@/lib/ui/format-amount";
import { getBaseUrl } from "@/lib/url";
import { Activity } from "./activity";
import { CopyLink } from "./copy-link";
import { Hero, HeroCoin } from "./hero";
import { QuickActions } from "./quick-actions";

// The public demo's Home shows the devnet demo invoice: the same amounts as /pay/demo.
// The status steps are example data and say so.
const STEPS = [
  { label: "Invoice created", time: "example", done: true },
  { label: "Sent to client", time: "example", done: true },
  { label: "Opened by client", time: "waiting", done: false },
  { label: "Paid on Solana", time: "—", done: false },
];

/** The conversation whose newest message is a client reply, newest first. */
function latestReply() {
  const withReplies = DEMO_CONVERSATIONS.filter((c) => lastMessage(c).direction === "received").sort((a, b) =>
    lastMessage(b).at.localeCompare(lastMessage(a).at),
  );
  const conversation = withReplies[0] ?? DEMO_CONVERSATIONS[0];
  return { ...conversation, reply: lastMessage(conversation) };
}

/**
 * The home screen, shared by the panel and the public demo (`base` "/demo").
 * It reads no session and no database: the panel passes its data in.
 */
export async function HomeView({
  base = "",
  dashboard = null,
}: {
  base?: "" | "/demo";
  /** The panel's invoices and payments, or null if they could not be loaded. */
  dashboard?: Dashboard | null;
}) {
  const demoPanel = base === "/demo";
  const demo = demoPanel ? await demoCard() : null;
  const latest = latestReply();
  const usdc = (units: bigint | undefined) => (units === undefined ? "—" : formatAmount(units, "USDC"));

  const reply = (
    // The newest voice reply from a client, so Home shows the conversation is two-way.
    <GlassCard as="section" aria-labelledby="reply-title" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id="reply-title" className="text-xl font-semibold">
          Latest reply
        </h2>
        <Badge tone="warning">Demo</Badge>
      </div>
      <p className="text-sm text-fg-muted">
        <span className="font-semibold text-fg">{latest.client}</span> · invoice {latest.invoiceNumber}
      </p>
      <p className="italic">“{latest.reply.text}”</p>
      <p className="text-sm text-fg-muted">In your language: {latest.reply.translation}</p>
      <div>
        <ButtonLink href={`${base}/reminders/inbox`} variant="secondary">
          Open message inbox
        </ButtonLink>
      </div>
    </GlassCard>
  );

  return (
    <>
      <PageHeader
        title="Home"
        display
        actions={
          <>
            <HeroCoin />
            {demoPanel ? <Button disabled>+ New invoice</Button> : <ButtonLink href="/invoices">+ New invoice</ButtonLink>}
          </>
        }
      />

      {/* Hero: compact amounts beside the animated currency coin. */}
      <Hero
        received={usdc(demo ? demo.totalUnits : dashboard?.receivedUnits)}
        tax={usdc(demo ? demo.taxUnits : dashboard?.taxUnits)}
      />
      <QuickActions base={base} unheardReplies={DEMO_CONVERSATIONS.reduce((sum, c) => sum + unheardReplies(c), 0)} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        {demo ? (
          <>
            <DemoPayCard {...demo} />
            <div className="flex flex-col gap-6">
              <ExampleStatus />
              {reply}
            </div>
          </>
        ) : (
          <>
            <Activity dashboard={dashboard} />
            <div>{reply}</div>
          </>
        )}
      </div>
    </>
  );
}

/** The demo invoice's amounts, link and QR code. */
async function demoCard() {
  const payUrl = new URL("/pay/demo", await getBaseUrl()).toString();
  // "H" error correction keeps the code readable with the logo in the middle.
  const qr = await QRCode.toDataURL(payUrl, { width: 320, margin: 1, errorCorrectionLevel: "H" });
  return { ...(await demoInvoiceAmounts()), payUrl, qr };
}

function DemoPayCard({ eurCents, totalUnits, simulatedRate, payUrl, qr }: Awaited<ReturnType<typeof demoCard>>) {
  return (
    <GlassCard as="section" aria-labelledby="qr-title" className="flex flex-col items-center gap-4 text-center">
      <div className="flex w-full flex-wrap items-center justify-between gap-2 text-left">
        <div>
          <h2 id="qr-title" className="text-xl font-semibold">
            {DEMO_LABEL}
          </h2>
          <p className="text-sm text-fg-muted">
            {formatAmount(eurCents, "EUR")} · {formatAmount(totalUnits, "USDC")} on devnet
            {simulatedRate && " · simulated rate"}
          </p>
        </div>
        <Badge tone="warning">Demo</Badge>
      </div>
      <div className="relative rounded-card bg-white p-3 shadow-xl">
        {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
        <img src={qr} alt="QR code that opens the pay page" width={200} height={200} className="rounded-lg" />
        <ZapyMark className="absolute top-1/2 left-1/2 size-11 -translate-x-1/2 -translate-y-1/2 ring-4 ring-white" />
      </div>
      <p className="text-sm text-fg-muted">
        Scan to open the pay page. It shows the Solana Pay code your client scans with their wallet.
      </p>
      <CopyLink url={payUrl} />
    </GlassCard>
  );
}

function ExampleStatus() {
  return (
    <GlassCard as="section" aria-labelledby="status-title">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 id="status-title" className="text-xl font-semibold">
          Status
        </h2>
        <Badge tone="warning">Example</Badge>
      </div>
      <ol className="flex flex-col gap-3">
        {STEPS.map((step) => (
          <li key={step.label} className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className={cx(
                "size-6 shrink-0 rounded-full",
                step.done
                  ? "bg-linear-to-br from-brand-from to-brand-to shadow-[inset_0_1px_0_rgb(255_255_255/0.6)]"
                  : "border-2 border-dashed border-control-line",
              )}
            />
            <span className="flex-1">
              {step.label}
              <span className="sr-only">{step.done ? " (done)" : " (not yet)"}</span>
            </span>
            <span className="text-sm text-fg-muted tabular-nums">{step.time}</span>
          </li>
        ))}
      </ol>
    </GlassCard>
  );
}
