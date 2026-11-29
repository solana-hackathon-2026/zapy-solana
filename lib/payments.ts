import "server-only";
import { isAddress, type Address } from "@solana/kit";
import { eurCentsToUsdcUnits, splitPayment, type Split } from "./money";
import { SIMULATED_RATE } from "./fx/simulated";

export type PaymentRequest = {
  invoiceId: string;
  label: string;
  eurCents: bigint;
  rateE8: bigint;
  simulatedRate: boolean;
  reference: Address;
  payoutWallet: Address;
  taxWallet: Address;
  totalUnits: bigint;
  mainUnits: bigint;
  taxUnits: bigint;
  /** Whole percentage set aside for taxes. */
  taxPercent: number;
};

export const DEMO_INVOICE_ID = "demo";
export const DEMO_LABEL = "Zapy demo invoice";
const DEMO_EUR_CENTS = 100n;
const DEMO_TAX_PERCENT = 20;

export type DemoAmounts = Split & { eurCents: bigint; rateE8: bigint; simulatedRate: boolean; taxPercent: number };

/**
 * The demo invoice's amounts. The home page and the pay page both read them here, so they always
 * match. The rate is always the simulated one: nothing is stored for the demo, so a moving rate
 * would change the amount between building a payment and checking it.
 */
export async function demoInvoiceAmounts(): Promise<DemoAmounts> {
  const rate = SIMULATED_RATE;
  return {
    eurCents: DEMO_EUR_CENTS,
    rateE8: rate.rateE8,
    simulatedRate: rate.simulated,
    taxPercent: DEMO_TAX_PERCENT,
    ...splitPayment(eurCentsToUsdcUnits(DEMO_EUR_CENTS, rate.rateE8), DEMO_TAX_PERCENT),
  };
}

/**
 * Why the demo invoice cannot load, in plain words, or null when it can.
 * The pay page shows this instead of a bare 404, so a missing setting is easy to fix.
 */
export function demoSetupProblem(): string | null {
  const payoutWallet = process.env.DEMO_PAYOUT_WALLET ?? "";
  const taxWallet = process.env.DEMO_TAX_WALLET ?? "";
  if (!payoutWallet || !taxWallet) return "DEMO_PAYOUT_WALLET and DEMO_TAX_WALLET are not both set in .env.local.";
  if (!isAddress(payoutWallet)) return "DEMO_PAYOUT_WALLET in .env.local is not a valid Solana address.";
  if (!isAddress(taxWallet)) return "DEMO_TAX_WALLET in .env.local is not a valid Solana address.";
  if (payoutWallet === taxWallet) return "DEMO_PAYOUT_WALLET and DEMO_TAX_WALLET must be two different addresses.";
  return null;
}

/**
 * Demo invoice configured only through server environment variables. Its reference comes
 * from the URL and its payments are not stored; stored invoices are in lib/checkout.
 * Amounts and destinations never come from the browser.
 */
export async function getPaymentRequest(
  invoiceId: string,
  reference: string | null,
): Promise<PaymentRequest | null> {
  const payoutWallet = process.env.DEMO_PAYOUT_WALLET ?? "";
  const taxWallet = process.env.DEMO_TAX_WALLET ?? "";
  if (invoiceId !== DEMO_INVOICE_ID || !reference || !isAddress(reference)) return null;
  if (!isAddress(payoutWallet) || !isAddress(taxWallet) || payoutWallet === taxWallet) return null;
  // A wallet is in every payment's transaction, so as a reference it would show one as this one.
  // A wallet without SOL holds no account, so findPayments alone does not catch it.
  if (reference === payoutWallet || reference === taxWallet) return null;

  return { invoiceId, label: DEMO_LABEL, reference, payoutWallet, taxWallet, ...(await demoInvoiceAmounts()) };
}
