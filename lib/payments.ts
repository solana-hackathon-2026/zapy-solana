import "server-only";
import { isAddress, type Address } from "@solana/kit";
import { eurCentsToUsdcUnits, splitPayment } from "./money";
import { getRate } from "./fx";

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
};

export const DEMO_INVOICE_ID = "demo";

/**
 * Risk-test invoice configured only through server environment variables.
 * The reference comes from the URL because there is no database yet. Amounts and
 * destinations never come from the browser.
 * TODO: replace with the payment_requests table.
 */
export async function getPaymentRequest(
  invoiceId: string,
  reference: string | null,
): Promise<PaymentRequest | null> {
  const payoutWallet = process.env.DEMO_PAYOUT_WALLET ?? "";
  const taxWallet = process.env.DEMO_TAX_WALLET ?? "";
  if (invoiceId !== DEMO_INVOICE_ID || !reference || !isAddress(reference)) return null;
  if (!isAddress(payoutWallet) || !isAddress(taxWallet) || payoutWallet === taxWallet) return null;

  const eurCents = 100n;
  const rate = await getRate();
  const split = splitPayment(eurCentsToUsdcUnits(eurCents, rate.rateE8), 20);
  return {
    invoiceId,
    label: "Zapy demo invoice",
    eurCents,
    rateE8: rate.rateE8,
    simulatedRate: rate.simulated,
    reference,
    payoutWallet,
    taxWallet,
    ...split,
  };
}
