// A quote fixes the amounts and wallets of one payment link for a short time.
import { generateKeyPairSigner, isAddress, type Address } from "@solana/kit";
import { getRate } from "@/lib/fx";
import { eurCentsToUsdcUnits, splitPayment } from "@/lib/money";
import type { CheckoutInvoice, CheckoutStore, Quote } from "./types";

export const QUOTE_MINUTES = 15;
/** A quote about to expire is not used: the payment could arrive after it. */
export const PAY_MARGIN_MS = 90_000;

export type Wallets = { payoutWallet: Address; taxWallet: Address; taxPercent: number };

/** Null until the freelancer has linked two different wallets. */
export function readyWallets({ freelancer }: CheckoutInvoice): Wallets | null {
  const { payoutWallet, taxWallet, taxPercent, walletVerifiedAt } = freelancer;
  if (!walletVerifiedAt || !payoutWallet || !taxWallet || payoutWallet === taxWallet) return null;
  if (!isAddress(payoutWallet) || !isAddress(taxWallet)) return null;
  return { payoutWallet, taxWallet, taxPercent };
}

/** True while the quote has time left and still matches the invoice, the wallets and the tax share. */
export function isCurrent(quote: Quote, invoice: CheckoutInvoice, wallets: Wallets, now: Date): boolean {
  return (
    quote.expiresAt.getTime() - now.getTime() > PAY_MARGIN_MS &&
    quote.amountEurCents === invoice.amountEurCents &&
    quote.payoutWallet === wallets.payoutWallet &&
    quote.taxWallet === wallets.taxWallet &&
    quote.taxUnits === splitPayment(quote.totalUnits, wallets.taxPercent).taxUnits
  );
}

/** The current quote, or a new one. Reusing it keeps a reloaded page from adding rows. */
export async function getQuote(
  store: CheckoutStore,
  invoice: CheckoutInvoice,
  quotes: readonly Quote[],
  wallets: Wallets,
  now = new Date(),
): Promise<Quote> {
  const current = quotes.find((quote) => isCurrent(quote, invoice, wallets, now));
  if (current) return current;

  const rate = await getRate();
  // Only the address is used; the generated private key is discarded.
  const { address: reference } = await generateKeyPairSigner();
  return store.createQuote(invoice, {
    reference,
    rateE8: rate.rateE8,
    rateSource: rate.source,
    amountEurCents: invoice.amountEurCents,
    ...splitPayment(eurCentsToUsdcUnits(invoice.amountEurCents, rate.rateE8), wallets.taxPercent),
    payoutWallet: wallets.payoutWallet,
    taxWallet: wallets.taxWallet,
    expiresAt: new Date(now.getTime() + QUOTE_MINUTES * 60_000),
  });
}
