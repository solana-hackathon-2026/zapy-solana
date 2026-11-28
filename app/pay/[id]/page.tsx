import { generateKeyPairSigner, isAddress } from "@solana/kit";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import { ZapyLogo, ZapyMark } from "@/components/brand";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge, buttonStyles, GlassCard } from "@/components/ui";
import { formatUnits, USDC_DECIMALS } from "@/lib/money";
import { DEMO_INVOICE_ID, demoSetupProblem, getPaymentRequest } from "@/lib/payments";
import { findPayments } from "@/lib/solana/find";
import { summarizePayments, type PaymentSummary } from "@/lib/solana/verify";
import { getBaseUrl } from "@/lib/url";
import PaymentStatus from "./payment-status";

export default async function PayPage({ params, searchParams }: PageProps<"/pay/[id]">) {
  const { id } = await params;
  const { ref } = await searchParams;
  if (id === DEMO_INVOICE_ID) {
    // The demo never shows a bare 404: a missing setting gets a clear message instead.
    const problem = demoSetupProblem();
    if (problem) {
      console.warn(`Demo pay page: ${problem}`);
      return <DemoSetupNeeded problem={problem} />;
    }
  }
  if (typeof ref !== "string" || !isAddress(ref)) {
    // No reference yet, or a broken one in the URL: start a fresh one.
    // Only the address is used; the generated private key is discarded.
    const { address } = await generateKeyPairSigner();
    redirect(`/pay/${encodeURIComponent(id)}?ref=${address}`);
  }
  const payment = await getPaymentRequest(id, ref);
  if (!payment) notFound();

  let initial: PaymentSummary = { status: "pending" };
  try {
    initial = summarizePayments(await findPayments(payment));
  } catch (cause) {
    // The page still loads: the payment route checks again before preparing a transaction.
    console.error("Could not check earlier payments", cause);
  }

  const api = new URL(`/api/pay/${encodeURIComponent(id)}?ref=${ref}`, await getBaseUrl());
  // Links with query parameters must be URL-encoded (Solana Pay spec).
  const link = `solana:${encodeURIComponent(api.toString())}`;
  // "H" error correction keeps the QR code readable with the logo covering its middle.
  const qr = await QRCode.toDataURL(link, { width: 320, margin: 1, errorCorrectionLevel: "H" });

  return (
    <div className="flex min-h-full flex-col">
      <header className="glass relative mx-2 mt-2 flex items-center justify-between gap-3 rounded-card px-4 py-3 md:mx-4 md:mt-4 md:px-6">
        <HomeLogo />
        <div className="flex items-center gap-2">
          <Badge tone="warning" className="whitespace-nowrap">
            <span className="sm:hidden">Devnet demo</span>
            <span className="hidden sm:inline">Devnet demo{payment.simulatedRate ? " · simulated rate" : ""}</span>
          </Badge>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 items-start gap-4 p-4 md:grid-cols-2 md:gap-6 md:p-8">
        <GlassCard as="section" aria-labelledby="invoice-title" className="flex flex-col gap-3 md:gap-6">
          <div>
            <p className="text-sm text-fg-muted">Invoice</p>
            <h1 id="invoice-title" className="text-2xl font-bold">
              {payment.label}
            </h1>
          </div>
          <dl className="flex flex-col gap-2 border-y border-line py-3 text-sm md:py-4">
            <div className="flex justify-between gap-4">
              <dt className="text-fg-muted">To the freelancer</dt>
              <dd className="tabular-nums">{formatUnits(payment.mainUnits, USDC_DECIMALS)} USDC</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-tax">To the tax wallet</dt>
              <dd className="tabular-nums text-tax">{formatUnits(payment.taxUnits, USDC_DECIMALS)} USDC</dd>
            </div>
          </dl>
          <div className="flex items-end justify-between gap-4">
            <span className="text-fg-muted">Total</span>
            <span className="text-3xl font-bold tabular-nums">{formatUnits(payment.eurCents, 2)} EUR</span>
          </div>
          <div className="rounded-button border border-line bg-control p-4">
            <p className="text-sm text-fg-muted">
              Amount in USDC
              {/* The rate must always be labelled: phones show it here instead of the header. */}
              {payment.simulatedRate && <span className="sm:hidden"> · simulated rate</span>}
            </p>
            <p className="text-2xl font-bold text-accent tabular-nums">
              {formatUnits(payment.totalUnits, USDC_DECIMALS)} USDC
            </p>
          </div>
        </GlassCard>

        <GlassCard as="section" aria-label="Payment" className="flex flex-col items-center gap-4 text-center max-md:has-data-paid:-order-1">
          <PaymentStatus
            reference={ref}
            initial={initial}
            amount={`${formatUnits(payment.totalUnits, USDC_DECIMALS)} USDC`}
          >
            <h2 className="text-2xl font-bold">Pay in seconds</h2>
            {/* On a phone the button comes first: nobody can scan their own screen. */}
            <div className="flex w-full flex-col items-center gap-4 md:flex-col-reverse">
              <div className="flex w-full flex-col gap-3">
                <a href={link} className={buttonStyles({ size: "lg", className: "w-full" })}>
                  Open in wallet app
                </a>
                {api.protocol !== "https:" && (
                  <p className="text-sm text-danger">Wallets need a public HTTPS URL to use this QR code.</p>
                )}
              </div>
              <div className="flex flex-col items-center gap-3">
                <p className="text-sm text-fg-muted md:hidden">Or scan this code from another device</p>
                <div className="relative rounded-card bg-white p-3 shadow-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
                  <img src={qr} alt="Solana Pay QR code" width={240} height={240} className="rounded-lg" />
                  <ZapyMark className="absolute top-1/2 left-1/2 size-12 -translate-x-1/2 -translate-y-1/2 ring-4 ring-white" />
                </div>
                <p className="hidden text-fg-muted md:block">Scan with your phone&apos;s wallet</p>
              </div>
            </div>
            <p className="text-xs text-fg-muted">
              Settled on Solana. The network fee is usually under $0.01. If this freelancer has never been
              paid in USDC before, the payment also opens their USDC accounts, a one-off deposit of about
              0.002 SOL each.
            </p>
          </PaymentStatus>
        </GlassCard>
      </main>
    </div>
  );
}

/** The way back to the landing page, for a visitor who arrived here to pay. */
function HomeLogo() {
  return (
    <Link href="/" aria-label="Zapy home page" className="inline-flex min-h-touch items-center rounded-button">
      {/* The tagline is left out on phones, where it would wrap. */}
      <ZapyLogo tagline="Secure payment" className="[&>span:nth-of-type(2)]:hidden sm:[&>span:nth-of-type(2)]:inline" />
    </Link>
  );
}

function DemoSetupNeeded({ problem }: { problem: string }) {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-4 p-6">
      <div className="flex items-center justify-between gap-3">
        <HomeLogo />
        <ThemeToggle />
      </div>
      <GlassCard as="section" className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">The demo payment is not set up yet</h1>
        <p className="text-fg-muted">{problem}</p>
        <p className="text-sm text-fg-muted">
          Add two different devnet wallet addresses to <code>.env.local</code>, then restart <code>npm run dev</code>.
        </p>
      </GlassCard>
    </main>
  );
}
