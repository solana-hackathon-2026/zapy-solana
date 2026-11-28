import QRCode from "qrcode";
import { ZapyCoin, ZapyMark } from "@/components/brand";
import { PageHeader } from "@/components/layout";
import { Badge, ButtonLink, GlassCard } from "@/components/ui";
import { demoInvoiceAmounts, DEMO_LABEL } from "@/lib/payments";
import { cx } from "@/lib/ui/cx";
import { formatAmount } from "@/lib/ui/format-amount";
import { getBaseUrl } from "@/lib/url";
import { CopyLink } from "./copy-link";

// Until invoices (#8) exist, Home shows the devnet demo invoice: the same amounts as /pay/demo.
// The status steps are example data and say so.
const STEPS = [
  { label: "Invoice created", time: "example", done: true },
  { label: "Sent to client", time: "example", done: true },
  { label: "Opened by client", time: "waiting", done: false },
  { label: "Paid on Solana", time: "—", done: false },
];

export default async function Page() {
  const payUrl = new URL("/pay/demo", await getBaseUrl()).toString();
  // "H" error correction keeps the code readable with the logo in the middle.
  const qr = await QRCode.toDataURL(payUrl, { width: 320, margin: 1, errorCorrectionLevel: "H" });
  const demo = await demoInvoiceAmounts();
  const eur = formatAmount(demo.eurCents, "EUR");

  return (
    <>
      <PageHeader title="Home" actions={<ButtonLink href="/invoices">+ New invoice</ButtonLink>} />

      {/* Hero: floating glass chips and a 3D coin over soft color. */}
      <GlassCard as="section" aria-labelledby="hero-title" className="grid gap-6 overflow-hidden md:grid-cols-2">
        <div className="flex flex-col justify-center gap-2">
          <h2 id="hero-title" className="text-3xl font-bold">
            Get paid in seconds
          </h2>
          <p className="max-w-sm text-fg-muted">
            Send a link, your client pays in USDC on Solana, and your tax share is set aside in the same payment.
          </p>
        </div>
        <div aria-hidden="true" className="relative min-h-52 sm:min-h-56">
          {/* Soft color circle behind the objects, like a spotlight. */}
          <div className="absolute top-1/2 left-1/2 size-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,var(--blob-violet),var(--blob-cyan)_55%,transparent_72%)] opacity-70" />
          <FloatingChip className="top-3 left-0 [--tilt:-6deg]" title="Received" detail={formatAmount(demo.totalUnits, "USDC")} />
          <FloatingChip
            className="top-26 left-6 [--tilt:-3deg] [animation-delay:-2s] sm:left-12"
            title="Tax set aside"
            detail={formatAmount(demo.taxUnits, "USDC")}
            tax
          />
          <div className="absolute right-0 bottom-2 animate-[float_6s_ease-in-out_infinite] [--tilt:12deg] [animation-delay:-3s] md:right-4">
            <ZapyCoin className="size-16 sm:size-24" />
          </div>
        </div>
      </GlassCard>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <GlassCard as="section" aria-labelledby="qr-title" className="flex flex-col items-center gap-4 text-center">
          <div className="flex w-full flex-wrap items-center justify-between gap-2 text-left">
            <div>
              <h2 id="qr-title" className="text-xl font-semibold">
                {DEMO_LABEL}
              </h2>
              <p className="text-sm text-fg-muted">
                {eur} · {formatAmount(demo.totalUnits, "USDC")} on devnet
                {demo.simulatedRate && " · simulated rate"}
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
          <div className="grid w-full gap-2 sm:grid-cols-2">
            <ButtonLink href="/pay/demo" variant="secondary">
              See it as the client
            </ButtonLink>
            <ButtonLink href="/reminders" variant="secondary">
              Send a voice message
            </ButtonLink>
          </div>
        </GlassCard>

        <div className="flex flex-col gap-6">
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

          <GlassCard as="section" aria-labelledby="voice-title" className="flex flex-col gap-3">
            <h2 id="voice-title" className="text-xl font-semibold">
              Reminders
            </h2>
            <p className="text-fg-muted">
              A short spoken note in your client&apos;s language: a payment reminder, a corrected invoice, or a payment
              claim. Their voice replies land in your message inbox.
            </p>
            <div className="flex flex-wrap gap-2">
              <ButtonLink href="/reminders">New message</ButtonLink>
              <ButtonLink href="/reminders/inbox" variant="secondary">
                Message inbox
              </ButtonLink>
            </div>
          </GlassCard>
        </div>
      </div>
    </>
  );
}

/** A tilted, floating glass chip like the ones in wallet marketing art. Decorative. */
function FloatingChip({
  title,
  detail,
  tax = false,
  className,
}: {
  title: string;
  detail: string;
  tax?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "glass absolute flex items-center gap-3 rounded-control px-4 py-3",
        "rotate-(--tilt) animate-[float_7s_ease-in-out_infinite]",
        className,
      )}
    >
      <ZapyMark className={cx("size-9", tax && "from-[#7fe3ff] to-[#3ec7ff]")} />
      <span className="flex flex-col leading-tight">
        <span className="text-sm text-fg-muted">{title}</span>
        <span className={cx("text-lg font-bold tabular-nums", tax && "text-tax")}>{detail}</span>
      </span>
    </div>
  );
}
