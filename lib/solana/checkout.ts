// Chooses how a payment request is paid: two plain USDC transfers, or the Zapy program.
import { createHash } from "node:crypto";
import { buildPaymentTransaction, type PaymentTransactionInput } from "./build";
import { buildProgramPaymentTransaction, MAX_TAX_BPS, splitOnChain } from "./zapy-program";

export type CheckoutInput = PaymentTransactionInput & { totalUnits: bigint; taxPercent: number };

/**
 * The program keeps one receipt per id. Deriving it from the reference gives every payment
 * link its own receipt, so the same link cannot be paid twice. 32 characters, the maximum.
 */
export const receiptId = (reference: string) => createHash("sha256").update(reference).digest("hex").slice(0, 32);

/** On only when the server asks for it and the program can make exactly the same split. */
export function usesProgram(input: CheckoutInput, flag = process.env.ZAPY_USE_PROGRAM): boolean {
  if (flag !== "1") return false;
  const taxBps = input.taxPercent * 100;
  if (!Number.isInteger(taxBps) || taxBps < 0 || taxBps > MAX_TAX_BPS) return false;
  const split = splitOnChain(input.totalUnits, taxBps);
  return split.mainUnits === input.mainUnits && split.taxUnits === input.taxUnits;
}

/** The unsigned transaction (base64) for the Solana Pay transaction request. */
export async function buildCheckoutTransaction(input: CheckoutInput): Promise<string> {
  if (!usesProgram(input)) return buildPaymentTransaction(input);
  const { payer, payoutWallet, taxWallet, reference, lifetime } = input;
  // The same refusal as the plain transfers.
  if (payer === payoutWallet || payer === taxWallet) {
    throw new RangeError("payer must differ from the destination wallets");
  }
  return buildProgramPaymentTransaction({
    payer,
    payoutWallet,
    taxWallet,
    reference,
    lifetime,
    invoiceId: receiptId(reference),
    amountUnits: input.totalUnits,
    taxBps: input.taxPercent * 100,
    memo: `zapy:${input.invoiceId}`,
  });
}
