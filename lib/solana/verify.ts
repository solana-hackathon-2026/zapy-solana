import { USDC_MINT } from "./constants";

/** Minimal shape of a getTransaction response (jsonParsed encoding). */
export type ChainTransaction = {
  meta: {
    err: unknown;
    preTokenBalances?: readonly TokenBalance[] | null;
    postTokenBalances?: readonly TokenBalance[] | null;
  } | null;
  transaction: { message: { accountKeys: readonly { pubkey: string }[] } };
};

type TokenBalance = {
  mint: string;
  owner?: string;
  uiTokenAmount: { amount: string };
};

export type ExpectedPayment = {
  reference: string;
  payoutWallet: string;
  taxWallet: string;
  mainUnits: bigint;
  taxUnits: bigint;
};

/** Stable error codes. */
export type VerifyError =
  | "TX_FAILED"
  | "REFERENCE_MISSING"
  | "MAIN_AMOUNT_MISMATCH"
  | "TAX_AMOUNT_MISMATCH";

export type VerifyResult =
  | { ok: true }
  | { ok: false; code: VerifyError; mainReceived: bigint; taxReceived: bigint };

function receivedBy(tx: ChainTransaction, owner: string): bigint {
  const sum = (balances: readonly TokenBalance[] | null | undefined) =>
    (balances ?? [])
      .filter((b) => b.mint === USDC_MINT && b.owner === owner)
      .reduce((total, b) => total + BigInt(b.uiTokenAmount.amount), 0n);
  return sum(tx.meta?.postTokenBalances) - sum(tx.meta?.preTokenBalances);
}

export function verifyPayment(tx: ChainTransaction, expected: ExpectedPayment): VerifyResult {
  if (!tx.meta || tx.meta.err !== null) {
    return { ok: false, code: "TX_FAILED", mainReceived: 0n, taxReceived: 0n };
  }
  const mainReceived = receivedBy(tx, expected.payoutWallet);
  const taxReceived = receivedBy(tx, expected.taxWallet);
  const fail = (code: VerifyError): VerifyResult => ({ ok: false, code, mainReceived, taxReceived });

  if (!tx.transaction.message.accountKeys.some((k) => k.pubkey === expected.reference)) {
    return fail("REFERENCE_MISSING");
  }
  if (mainReceived !== expected.mainUnits) return fail("MAIN_AMOUNT_MISMATCH");
  if (taxReceived !== expected.taxUnits) return fail("TAX_AMOUNT_MISMATCH");
  return { ok: true };
}

export type PaymentOutcome =
  | { status: "confirmed" }
  | { status: "review"; reason: VerifyError | "QUOTE_EXPIRED" | "ALREADY_PAID" }
  | { status: "ignored" };

/**
 * Decides what to record. Money that reached either wallet is never discarded:
 * anything unexpected goes to "review".
 */
export function classifyPayment(
  result: VerifyResult,
  context: { paidAt: Date; quoteExpiresAt: Date; invoiceAlreadyPaid: boolean },
): PaymentOutcome {
  if (!result.ok) {
    return result.mainReceived > 0n || result.taxReceived > 0n
      ? { status: "review", reason: result.code }
      : { status: "ignored" };
  }
  if (context.invoiceAlreadyPaid) return { status: "review", reason: "ALREADY_PAID" };
  if (context.paidAt > context.quoteExpiresAt) return { status: "review", reason: "QUOTE_EXPIRED" };
  return { status: "confirmed" };
}
