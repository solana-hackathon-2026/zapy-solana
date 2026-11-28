import { generateKeyPairSigner, isAddress } from "@solana/kit";
import { notFound, redirect } from "next/navigation";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { GlassCard } from "@/components/ui";
import { checkoutStore } from "@/lib/checkout/data";
import { logCheckoutError } from "@/lib/checkout/log";
import { getQuote, isCurrent, readyWallets } from "@/lib/checkout/quote";
import { invoiceState, recordPayments } from "@/lib/checkout/sync";
import type { CheckoutState, Quote } from "@/lib/checkout/types";
import { isSimulatedSource } from "@/lib/fx/simulated";
import { isId } from "@/lib/invoices/input";
import { DEMO_INVOICE_ID, demoSetupProblem, getPaymentRequest } from "@/lib/payments";
import { findPayments } from "@/lib/solana/find";
import { summarizePayments } from "@/lib/solana/verify";
import { HomeLogo } from "./home-logo";
import { PayScreen, usdc } from "./pay-screen";
import { PayWays } from "./pay-ways";
import PaymentStatus from "./payment-status";
import { PaymentView } from "./payment-view";

export default async function PayPage({ params, searchParams }: PageProps<"/pay/[id]">) {
  const { id } = await params;
  const { ref } = await searchParams;
  const reference = typeof ref === "string" ? ref : null;
  if (id === DEMO_INVOICE_ID) return demoPayment(reference);
  if (!isId(id)) notFound();
  return invoicePayment(id, reference);
}

async function invoicePayment(id: string, reference: string | null) {
  const store = checkoutStore();
  const invoice = await store.invoice(id);
  if (!invoice) notFound();
  const quotes = await store.quotes(invoice);
  try {
    await recordPayments(store, invoice, quotes);
  } catch (cause) {
    // The page still loads: the payment route checks again before preparing a transaction.
    logCheckoutError("could not check earlier payments", cause);
  }
  const { state, quoteId } = await invoiceState(store, invoice);

  const screen = {
    badge: "Devnet",
    title: `Invoice ${invoice.number}`,
    from: invoice.freelancer.displayName,
    description: invoice.description,
    eurCents: invoice.amountEurCents,
  };
  // The label follows the quote whose amounts are shown: its rate was saved with it.
  const shownAmounts = (quote?: Quote) => ({
    amounts: quote,
    simulatedRate: quote !== undefined && isSimulatedSource(quote.rateSource),
  });
  const message = (shown: CheckoutState) => {
    const paid = quotes.find((quote) => quote.id === quoteId);
    return (
      <PayScreen {...screen} {...shownAmounts(paid)}>
        <PaymentView state={shown} amount={paid ? usdc(paid.totalUnits) : ""} retryHref={`/pay/${id}`} />
      </PayScreen>
    );
  };
  if (state.status !== "pending") return message(state);

  const wallets = readyWallets(invoice);
  if (!wallets) {
    return (
      <PayScreen {...screen} {...shownAmounts()}>
        <h2 className="text-2xl font-bold">This invoice cannot be paid yet</h2>
        <p className="text-fg-muted">The freelancer has not finished setting up payments. Try again later.</p>
      </PayScreen>
    );
  }

  const quote = quotes.find((item) => item.reference === reference);
  if (!quote) {
    // No reference yet, or one that is not this invoice's: use the current quote.
    const current = await getQuote(store, invoice, quotes, wallets);
    redirect(`/pay/${id}?ref=${current.reference}`);
  }
  if (!isCurrent(quote, invoice, wallets, new Date())) return message({ status: "expired" });

  return (
    <PayScreen {...screen} {...shownAmounts(quote)}>
      {/* The key starts the status over when the page moves to another quote. */}
      <PaymentStatus
        key={quote.reference}
        invoiceId={id}
        reference={quote.reference}
        initial={state}
        amount={usdc(quote.totalUnits)}
        retryHref={`/pay/${id}`}
      >
        <PayWays invoiceId={id} reference={quote.reference} />
      </PaymentStatus>
    </PayScreen>
  );
}

/** The demo invoice, configured by environment variables. Nothing is stored. */
async function demoPayment(reference: string | null) {
  // The demo never shows a bare 404: a missing setting gets a clear message instead.
  const problem = demoSetupProblem();
  if (problem) {
    console.warn(`Demo pay page: ${problem}`);
    return <DemoSetupNeeded problem={problem} />;
  }
  if (!reference || !isAddress(reference)) {
    // No reference yet, or a broken one in the URL: start a fresh one.
    // Only the address is used; the generated private key is discarded.
    const { address } = await generateKeyPairSigner();
    redirect(`/pay/${DEMO_INVOICE_ID}?ref=${address}`);
  }
  const payment = await getPaymentRequest(DEMO_INVOICE_ID, reference);
  if (!payment) notFound();

  let initial: CheckoutState = { status: "pending" };
  try {
    initial = summarizePayments(await findPayments(payment));
  } catch (cause) {
    // The page still loads: the payment route checks again before preparing a transaction.
    console.error("Could not check earlier payments", cause);
  }

  return (
    <PayScreen
      badge="Devnet demo"
      simulatedRate={payment.simulatedRate}
      title={payment.label}
      eurCents={payment.eurCents}
      amounts={payment}
    >
      <PaymentStatus reference={reference} initial={initial} amount={usdc(payment.totalUnits)}>
        <PayWays invoiceId={DEMO_INVOICE_ID} reference={reference} />
      </PaymentStatus>
    </PayScreen>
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
