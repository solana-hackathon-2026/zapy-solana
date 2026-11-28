import { describe, expect, it } from "vitest";
import { USDC_MINT } from "@/lib/solana/constants";
import {
  classifyPayment,
  summarizePayments,
  verifyPayment,
  type ChainTransaction,
} from "@/lib/solana/verify";

const expected = {
  reference: "REF",
  payoutWallet: "MAIN",
  taxWallet: "TAX",
  mainUnits: 800n,
  taxUnits: 200n,
};

function tx(options: { main?: string; tax?: string; mint?: string; err?: unknown; ref?: string } = {}) {
  const { main = "800", tax = "200", mint = USDC_MINT, err = null, ref = "REF" } = options;
  const balance = (owner: string, amount: string) => ({ mint, owner, uiTokenAmount: { amount } });
  return {
    meta: {
      err,
      preTokenBalances: [balance("MAIN", "50")],
      postTokenBalances: [balance("MAIN", String(50n + BigInt(main))), balance("TAX", tax)],
    },
    transaction: { message: { accountKeys: [{ pubkey: "PAYER" }, { pubkey: ref }] } },
  } satisfies ChainTransaction;
}

describe("verifyPayment", () => {
  it("accepts the exact payment", () => {
    expect(verifyPayment(tx(), expected)).toEqual({ ok: true });
  });

  it.each([
    [{ err: { InstructionError: [] } }, "TX_FAILED"],
    [{ ref: "OTHER" }, "REFERENCE_MISSING"],
    [{ mint: "FAKE" }, "MAIN_AMOUNT_MISMATCH"],
    [{ main: "799" }, "MAIN_AMOUNT_MISMATCH"],
    [{ tax: "0" }, "TAX_AMOUNT_MISMATCH"],
  ])("rejects %o", (options, code) => {
    expect(verifyPayment(tx(options), expected)).toMatchObject({ ok: false, code });
  });
});

describe("classifyPayment", () => {
  const context = {
    paidAt: new Date("2026-11-28T10:00:00Z"),
    quoteExpiresAt: new Date("2026-11-28T10:15:00Z"),
    invoiceAlreadyPaid: false,
  };
  const valid = verifyPayment(tx(), expected);

  it("confirms a valid, timely, first payment", () => {
    expect(classifyPayment(valid, context)).toEqual({ status: "confirmed" });
  });

  it("sends late, duplicate and partial payments to review", () => {
    expect(classifyPayment(valid, { ...context, invoiceAlreadyPaid: true })).toMatchObject({ reason: "ALREADY_PAID" });
    expect(classifyPayment(valid, { ...context, paidAt: new Date("2026-11-28T11:00:00Z") })).toMatchObject({ reason: "QUOTE_EXPIRED" });
    expect(classifyPayment(verifyPayment(tx({ main: "1" }), expected), context)).toMatchObject({ status: "review" });
  });

  it("ignores transactions that moved no money to us", () => {
    expect(classifyPayment(verifyPayment(tx({ main: "0", tax: "0" }), expected), context)).toEqual({ status: "ignored" });
  });
});

describe("summarizePayments", () => {
  const found = (signature: string, options: Parameters<typeof tx>[0] = {}) => ({
    signature,
    result: verifyPayment(tx(options), expected),
  });
  const failed = found("FAILED", { err: { InstructionError: [] } });
  const empty = found("EMPTY", { main: "0", tax: "0" });
  const partial = found("PARTIAL", { main: "1" });
  const valid = found("VALID");

  it("stays pending without transactions", () => {
    expect(summarizePayments([])).toEqual({ status: "pending" });
  });

  it("ignores failed transactions and those that moved no funds", () => {
    expect(summarizePayments([failed, empty])).toEqual({ status: "pending" });
  });

  it("sends an unexpected payment that moved funds to review, skipping empty attempts", () => {
    expect(summarizePayments([failed, empty, partial])).toEqual({
      status: "review",
      signature: "PARTIAL",
      code: "MAIN_AMOUNT_MISMATCH",
    });
  });

  it("reports paid when a valid payment exists among other attempts", () => {
    expect(summarizePayments([failed, partial, valid])).toEqual({ status: "paid", signature: "VALID" });
  });
});
