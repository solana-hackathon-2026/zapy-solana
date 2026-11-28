import { MEMO_PROGRAM_ADDRESS, parseAddMemoInstruction } from "@solana-program/memo";
import {
  decompileTransactionMessage,
  generateKeyPairSigner,
  getBase64Encoder,
  getCompiledTransactionMessageDecoder,
  getTransactionDecoder,
  type Blockhash,
} from "@solana/kit";
import { afterEach, describe, expect, it, vi } from "vitest";
import { splitPayment } from "@/lib/money";
import { buildCheckoutTransaction, receiptId, usesProgram, type CheckoutInput } from "@/lib/solana/checkout";
import { USDC_MINT } from "@/lib/solana/constants";
import { verifyPayment } from "@/lib/solana/verify";
import { findReceiptAddress, ZAPY_PROGRAM_ADDRESS } from "@/lib/solana/zapy-program";

const key = async () => (await generateKeyPairSigner()).address;

async function setup(taxPercent = 20, total = 1_100_000n): Promise<CheckoutInput> {
  return {
    invoiceId: "demo",
    payer: await key(),
    payoutWallet: await key(),
    taxWallet: await key(),
    reference: await key(),
    taxPercent,
    ...splitPayment(total, taxPercent),
    lifetime: { blockhash: "11111111111111111111111111111111" as Blockhash, lastValidBlockHeight: 1n },
  };
}

function decode(base64: string) {
  const transaction = getTransactionDecoder().decode(getBase64Encoder().encode(base64));
  const compiled = getCompiledTransactionMessageDecoder().decode(transaction.messageBytes);
  return { accounts: compiled.staticAccounts as readonly string[], message: decompileTransactionMessage(compiled) };
}

const callsProgram = (message: ReturnType<typeof decode>["message"]) =>
  message.instructions.some((i) => i.programAddress === ZAPY_PROGRAM_ADDRESS);

describe("receiptId", () => {
  it("is 32 characters, stable, and different for each payment link", async () => {
    const [a, b] = [await key(), await key()];
    expect(receiptId(a)).toMatch(/^[0-9a-f]{32}$/);
    expect(receiptId(a)).toBe(receiptId(a));
    expect(receiptId(a)).not.toBe(receiptId(b));
  });
});

describe("usesProgram", () => {
  it("is off unless the server variable is 1", async () => {
    const input = await setup();
    expect([undefined, "", "0", "true"].map((flag) => usesProgram(input, flag ?? ""))).toEqual([false, false, false, false]);
    expect(usesProgram(input, "1")).toBe(true);
  });

  it("is off for splits the program cannot make", async () => {
    expect(usesProgram(await setup(50), "1")).toBe(true);
    expect(usesProgram(await setup(51), "1")).toBe(false);
    const input = await setup();
    expect(usesProgram({ ...input, mainUnits: input.mainUnits - 1n, taxUnits: input.taxUnits + 1n }, "1")).toBe(false);
  });

  it.each([1n, 3n, 999_999n, 1_100_001n])("rounds like the app for %s units", async (total) => {
    for (const percent of [0, 7, 33, 50]) expect(usesProgram(await setup(percent, total), "1")).toBe(true);
  });
});

describe("buildCheckoutTransaction", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("builds the plain transfers by default", async () => {
    vi.stubEnv("ZAPY_USE_PROGRAM", "");
    const { message } = decode(await buildCheckoutTransaction(await setup()));
    expect(callsProgram(message)).toBe(false);
  });

  it("calls the program with the memo, the reference and a receipt for this link", async () => {
    vi.stubEnv("ZAPY_USE_PROGRAM", "1");
    const input = await setup();
    const { accounts, message } = decode(await buildCheckoutTransaction(input));

    expect(callsProgram(message)).toBe(true);
    const memo = message.instructions.find((i) => i.programAddress === MEMO_PROGRAM_ADDRESS)!;
    expect(parseAddMemoInstruction(memo as Parameters<typeof parseAddMemoInstruction>[0]).data.memo).toBe("zapy:demo");
    expect(accounts).toContain(input.reference);
    expect(accounts).toContain(await findReceiptAddress(input.payoutWallet, receiptId(input.reference)));
  });

  it("refuses a payer that is a destination", async () => {
    vi.stubEnv("ZAPY_USE_PROGRAM", "1");
    const input = await setup();
    await expect(buildCheckoutTransaction({ ...input, payer: input.taxWallet })).rejects.toThrow(RangeError);
  });

  it("is verified like any payment: by the reference and what arrived", async () => {
    vi.stubEnv("ZAPY_USE_PROGRAM", "1");
    const input = await setup();
    const { accounts } = decode(await buildCheckoutTransaction(input));
    // The balances a node reports include the transfers the program makes inside its call.
    const balance = (owner: string, amount: bigint) => ({ mint: USDC_MINT, owner, uiTokenAmount: { amount: String(amount) } });
    const onChain = {
      meta: {
        err: null,
        preTokenBalances: [],
        postTokenBalances: [balance(input.payoutWallet, input.mainUnits), balance(input.taxWallet, input.taxUnits)],
      },
      transaction: { message: { accountKeys: accounts.map((pubkey) => ({ pubkey })) } },
    };
    expect(verifyPayment(onChain, input)).toEqual({ ok: true });
  });
});
