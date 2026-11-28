import { MEMO_PROGRAM_ADDRESS, parseAddMemoInstruction } from "@solana-program/memo";
import { parseTransferCheckedInstruction, TOKEN_PROGRAM_ADDRESS } from "@solana-program/token";
import {
  decompileTransactionMessage,
  generateKeyPairSigner,
  getBase64Encoder,
  getCompiledTransactionMessageDecoder,
  getTransactionDecoder,
  type Blockhash,
} from "@solana/kit";
import { describe, expect, it } from "vitest";
import { buildPaymentTransaction } from "@/lib/solana/build";

const key = async () => (await generateKeyPairSigner()).address;

async function setup() {
  return {
    invoiceId: "demo",
    payer: await key(),
    payoutWallet: await key(),
    taxWallet: await key(),
    reference: await key(),
    mainUnits: 880_000n,
    taxUnits: 220_000n,
    lifetime: { blockhash: "11111111111111111111111111111111" as Blockhash, lastValidBlockHeight: 1n },
  };
}

function decode(base64: string) {
  const transaction = getTransactionDecoder().decode(getBase64Encoder().encode(base64));
  const compiled = getCompiledTransactionMessageDecoder().decode(transaction.messageBytes);
  return { transaction, message: decompileTransactionMessage(compiled) };
}

function transfers(message: ReturnType<typeof decode>["message"]) {
  return message.instructions.filter((i) => i.programAddress === TOKEN_PROGRAM_ADDRESS);
}

describe("buildPaymentTransaction", () => {
  it("creates two transfers, the reference and a single unsigned payer signature", async () => {
    const input = await setup();
    const { transaction, message } = decode(await buildPaymentTransaction(input));

    expect(Object.keys(transaction.signatures)).toEqual([input.payer]);
    expect(message.feePayer.address).toBe(input.payer);
    expect(message.instructions).toHaveLength(5);
    const amounts = transfers(message).map(
      (i) => parseTransferCheckedInstruction(i as Parameters<typeof parseTransferCheckedInstruction>[0]).data.amount,
    );
    expect(amounts).toEqual([880_000n, 220_000n]);
    expect(transfers(message)[0].accounts?.map((a) => a.address)).toContain(input.reference);
  });

  it("adds a memo with the invoice id", async () => {
    const { message } = decode(await buildPaymentTransaction(await setup()));
    const memos = message.instructions.filter((i) => i.programAddress === MEMO_PROGRAM_ADDRESS);

    expect(memos).toHaveLength(1);
    expect(parseAddMemoInstruction(memos[0] as Parameters<typeof parseAddMemoInstruction>[0]).data.memo).toBe(
      "zapy:demo",
    );
  });

  it("omits an empty transfer", async () => {
    const input = await setup();
    const { message } = decode(await buildPaymentTransaction({ ...input, taxUnits: 0n }));
    expect(transfers(message)).toHaveLength(1);
  });

  it("rejects equal destinations and self payment", async () => {
    const input = await setup();
    await expect(buildPaymentTransaction({ ...input, taxWallet: input.payoutWallet })).rejects.toThrow(RangeError);
    await expect(buildPaymentTransaction({ ...input, payer: input.taxWallet })).rejects.toThrow(RangeError);
  });
});
