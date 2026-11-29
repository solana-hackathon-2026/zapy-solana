// Client for the Zapy Anchor program (programs/zapy/src/lib.rs), deployed on devnet.
// Hand-written equivalent of the Anchor IDL: if the Rust instruction or its accounts change,
// update this file and tests/zapy-program.test.ts together.
import {
  findAssociatedTokenPda,
  getCreateAssociatedTokenIdempotentInstruction,
  TOKEN_PROGRAM_ADDRESS,
} from "@solana-program/token";
import { getAddMemoInstruction } from "@solana-program/memo";
import {
  AccountRole,
  address,
  appendTransactionMessageInstructions,
  compileTransaction,
  createNoopSigner,
  createTransactionMessage,
  getAddressEncoder,
  getBase64EncodedWireTransaction,
  getProgramDerivedAddress,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  type Address,
  type Blockhash,
  type Instruction,
} from "@solana/kit";
import { USDC_MINT } from "./constants";

export const ZAPY_PROGRAM_ADDRESS = address("BZBgXsi8woRijDmjVzYXGNHCWpkeMkLLh8tpwNXXaroA");
const SYSTEM_PROGRAM_ADDRESS = address("11111111111111111111111111111111");

/** First 8 bytes of sha256("global:pay_invoice"): how Anchor recognises the instruction. */
export const PAY_INVOICE_DISCRIMINATOR = new Uint8Array([104, 6, 62, 239, 197, 206, 208, 220]);
/** Same limits as the program, checked here so a bad call fails before the wallet opens. */
export const MAX_INVOICE_ID_BYTES = 32;
export const MAX_TAX_BPS = 5_000;
const U64_MAX = (1n << 64n) - 1n;

export type PayInvoiceInput = {
  /** Wallet that pays: fee payer and token authority. */
  payer: Address;
  payoutWallet: Address;
  taxWallet: Address;
  /** 1 to 32 bytes. Public on chain: never put personal data in it. */
  invoiceId: string;
  /** Total in USDC base units (6 decimals). The program splits it. */
  amountUnits: bigint;
  /** Tax share in basis points: 2_000 = 20%. At most 5_000. */
  taxBps: number;
};

async function usdcAccountOf(owner: Address) {
  const [ata] = await findAssociatedTokenPda({ owner, mint: USDC_MINT, tokenProgram: TOKEN_PROGRAM_ADDRESS });
  return ata;
}

/** The receipt account for an invoice. It exists once the invoice is paid. */
export async function findReceiptAddress(payoutWallet: Address, invoiceId: string): Promise<Address> {
  const [pda] = await getProgramDerivedAddress({
    programAddress: ZAPY_PROGRAM_ADDRESS,
    seeds: ["receipt", getAddressEncoder().encode(payoutWallet), new TextEncoder().encode(invoiceId)],
  });
  return pda;
}

/** Splits the total the same way the program does: tax rounded down, the rest to payout. */
export function splitOnChain(amountUnits: bigint, taxBps: number) {
  const taxUnits = (amountUnits * BigInt(taxBps)) / 10_000n;
  return { mainUnits: amountUnits - taxUnits, taxUnits };
}

/** Borsh: discriminator, invoice_id (u32 length + utf8), amount (u64 LE), tax_bps (u16 LE). */
export function encodePayInvoiceData(invoiceId: string, amountUnits: bigint, taxBps: number): Uint8Array {
  const id = new TextEncoder().encode(invoiceId);
  if (id.length === 0 || id.length > MAX_INVOICE_ID_BYTES) throw new RangeError("invoice id must be 1 to 32 bytes");
  if (amountUnits <= 0n || amountUnits > U64_MAX) throw new RangeError("invalid amount");
  if (!Number.isInteger(taxBps) || taxBps < 0 || taxBps > MAX_TAX_BPS) throw new RangeError("tax share must be 0 to 50%");

  const data = new Uint8Array(8 + 4 + id.length + 8 + 2);
  const view = new DataView(data.buffer);
  data.set(PAY_INVOICE_DISCRIMINATOR, 0);
  view.setUint32(8, id.length, true);
  data.set(id, 12);
  view.setBigUint64(12 + id.length, amountUnits, true);
  view.setUint16(20 + id.length, taxBps, true);
  return data;
}

/** The `pay_invoice` instruction, with accounts in the order the program declares them. */
export async function getPayInvoiceInstruction(input: PayInvoiceInput): Promise<Instruction> {
  const { payer, payoutWallet, taxWallet, invoiceId } = input;
  if (payoutWallet === taxWallet) throw new RangeError("payout and tax wallets must differ");
  const data = encodePayInvoiceData(invoiceId, input.amountUnits, input.taxBps);
  const signer = createNoopSigner(payer);

  return {
    programAddress: ZAPY_PROGRAM_ADDRESS,
    accounts: [
      { address: payer, role: AccountRole.WRITABLE_SIGNER, signer },
      { address: USDC_MINT, role: AccountRole.READONLY },
      { address: await usdcAccountOf(payer), role: AccountRole.WRITABLE },
      { address: payoutWallet, role: AccountRole.READONLY },
      { address: taxWallet, role: AccountRole.READONLY },
      { address: await usdcAccountOf(payoutWallet), role: AccountRole.WRITABLE },
      { address: await usdcAccountOf(taxWallet), role: AccountRole.WRITABLE },
      { address: await findReceiptAddress(payoutWallet, invoiceId), role: AccountRole.WRITABLE },
      { address: TOKEN_PROGRAM_ADDRESS, role: AccountRole.READONLY },
      { address: SYSTEM_PROGRAM_ADDRESS, role: AccountRole.READONLY },
    ],
    data,
  } as Instruction;
}

/**
 * Same shape as `buildPaymentTransaction` in ./build.ts, but the split happens in the Zapy program.
 * Returns the unsigned transaction (base64) for a Solana Pay transaction request.
 * `reference` is appended as an extra read-only account, so `findReference` still finds the payment.
 */
export async function buildProgramPaymentTransaction(
  input: PayInvoiceInput & {
    reference: Address;
    lifetime: { blockhash: Blockhash; lastValidBlockHeight: bigint };
    /** Public on chain: never put personal data in it. */
    memo?: string;
  },
): Promise<string> {
  const signer = createNoopSigner(input.payer);
  const instructions: Instruction[] = input.memo ? [getAddMemoInstruction({ memo: input.memo })] : [];
  // The program needs both destination USDC accounts to exist.
  for (const owner of [input.payoutWallet, input.taxWallet]) {
    instructions.push(
      getCreateAssociatedTokenIdempotentInstruction({ payer: signer, ata: await usdcAccountOf(owner), owner, mint: USDC_MINT }),
    );
  }
  const pay = await getPayInvoiceInstruction(input);
  instructions.push({ ...pay, accounts: [...(pay.accounts ?? []), { address: input.reference, role: AccountRole.READONLY }] });

  const message = pipe(
    createTransactionMessage({ version: "legacy" }),
    (m) => setTransactionMessageFeePayerSigner(signer, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(input.lifetime, m),
    (m) => appendTransactionMessageInstructions(instructions, m),
  );
  return getBase64EncodedWireTransaction(compileTransaction(message));
}
