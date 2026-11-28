import { createHash } from "node:crypto";
import { address } from "@solana/kit";
import { describe, expect, it } from "vitest";
import {
  buildProgramPaymentTransaction,
  encodePayInvoiceData,
  findReceiptAddress,
  getPayInvoiceInstruction,
  PAY_INVOICE_DISCRIMINATOR,
  splitOnChain,
  ZAPY_PROGRAM_ADDRESS,
} from "@/lib/solana/zapy-program";

const payer = address("9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin");
const payout = address("So11111111111111111111111111111111111111112");
const tax = address("Vote111111111111111111111111111111111111111");
const input = { payer, payoutWallet: payout, taxWallet: tax, invoiceId: "INV-001", amountUnits: 1_100_000n, taxBps: 2_000 };

describe("zapy program client", () => {
  it("uses Anchor's discriminator for pay_invoice", () => {
    const expected = createHash("sha256").update("global:pay_invoice").digest().subarray(0, 8);
    expect([...PAY_INVOICE_DISCRIMINATOR]).toEqual([...expected]);
  });

  it("encodes the arguments as borsh", () => {
    const data = encodePayInvoiceData("AB", 258n, 513);
    expect([...data.subarray(8)]).toEqual([2, 0, 0, 0, 65, 66, 2, 1, 0, 0, 0, 0, 0, 0, 1, 2]);
  });

  it("rejects what the program would reject", () => {
    expect(() => encodePayInvoiceData("", 1n, 0)).toThrow();
    expect(() => encodePayInvoiceData("x".repeat(33), 1n, 0)).toThrow();
    expect(() => encodePayInvoiceData("a", 0n, 0)).toThrow();
    expect(() => encodePayInvoiceData("a", 1n, 5_001)).toThrow();
    return expect(getPayInvoiceInstruction({ ...input, taxWallet: payout })).rejects.toThrow();
  });

  it("splits like the program: tax rounded down", () => {
    expect(splitOnChain(1_100_000n, 2_000)).toEqual({ mainUnits: 880_000n, taxUnits: 220_000n });
    expect(splitOnChain(3n, 3_333)).toEqual({ mainUnits: 3n, taxUnits: 0n });
  });

  it("lists the accounts in the program's order", async () => {
    const ix = await getPayInvoiceInstruction(input);
    expect(ix.programAddress).toBe(ZAPY_PROGRAM_ADDRESS);
    expect(ix.accounts).toHaveLength(10);
    expect(ix.accounts?.[0].address).toBe(payer);
    expect(ix.accounts?.[3].address).toBe(payout);
    expect(ix.accounts?.[4].address).toBe(tax);
    expect(ix.accounts?.[7].address).toBe(await findReceiptAddress(payout, "INV-001"));
  });

  it("gives each invoice its own receipt", async () => {
    expect(await findReceiptAddress(payout, "INV-001")).not.toBe(await findReceiptAddress(payout, "INV-002"));
  });

  it("builds a transaction for a Solana Pay request", async () => {
    const tx = await buildProgramPaymentTransaction({
      ...input,
      reference: address("SysvarRent111111111111111111111111111111111"),
      lifetime: { blockhash: address("EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG") as never, lastValidBlockHeight: 1n },
    });
    expect(typeof tx).toBe("string");
    expect(tx.length).toBeGreaterThan(100);
  });
});
