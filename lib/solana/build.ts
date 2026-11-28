import { getAddMemoInstruction } from "@solana-program/memo";
import {
  findAssociatedTokenPda,
  getCreateAssociatedTokenIdempotentInstruction,
  getTransferCheckedInstruction,
  TOKEN_PROGRAM_ADDRESS,
} from "@solana-program/token";
import {
  AccountRole,
  appendTransactionMessageInstructions,
  compileTransaction,
  createNoopSigner,
  createTransactionMessage,
  getBase64EncodedWireTransaction,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  type Address,
  type Blockhash,
  type Instruction,
} from "@solana/kit";
import { USDC_DECIMALS } from "../money";
import { USDC_MINT } from "./constants";

export type PaymentTransactionInput = {
  /** Written on chain as a public memo: never put personal data in it. */
  invoiceId: string;
  /** Wallet that pays: fee payer and token authority. */
  payer: Address;
  payoutWallet: Address;
  taxWallet: Address;
  mainUnits: bigint;
  taxUnits: bigint;
  /** Unique key used to find this payment on chain. */
  reference: Address;
  lifetime: { blockhash: Blockhash; lastValidBlockHeight: bigint };
};

async function usdcAccountOf(owner: Address) {
  const [ata] = await findAssociatedTokenPda({
    owner,
    mint: USDC_MINT,
    tokenProgram: TOKEN_PROGRAM_ADDRESS,
  });
  return ata;
}

/** Builds the unsigned transaction (base64) that splits one payment into two transfers. */
export async function buildPaymentTransaction(input: PaymentTransactionInput): Promise<string> {
  const { payer, payoutWallet, taxWallet, mainUnits, taxUnits, reference } = input;
  if (payoutWallet === taxWallet) throw new RangeError("payout and tax wallets must differ");
  if (payer === payoutWallet || payer === taxWallet) {
    throw new RangeError("payer must differ from the destination wallets");
  }
  if (mainUnits < 0n || taxUnits < 0n || mainUnits + taxUnits <= 0n) {
    throw new RangeError("invalid amounts");
  }

  const signer = createNoopSigner(payer);
  const source = await usdcAccountOf(payer);
  const transfers = [
    { owner: payoutWallet, amount: mainUnits },
    { owner: taxWallet, amount: taxUnits },
  ].filter((transfer) => transfer.amount > 0n);

  const instructions: Instruction[] = [getAddMemoInstruction({ memo: `zapy:${input.invoiceId}` })];
  for (const [index, { owner, amount }] of transfers.entries()) {
    const destination = await usdcAccountOf(owner);
    instructions.push(
      getCreateAssociatedTokenIdempotentInstruction({
        payer: signer,
        ata: destination,
        owner,
        mint: USDC_MINT,
      }),
    );
    const transfer = getTransferCheckedInstruction({
      source,
      mint: USDC_MINT,
      destination,
      authority: signer,
      amount,
      decimals: USDC_DECIMALS,
    });
    instructions.push(
      index === 0
        ? { ...transfer, accounts: [...transfer.accounts, { address: reference, role: AccountRole.READONLY }] }
        : transfer,
    );
  }

  const message = pipe(
    createTransactionMessage({ version: "legacy" }),
    (m) => setTransactionMessageFeePayerSigner(signer, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(input.lifetime, m),
    (m) => appendTransactionMessageInstructions(instructions, m),
  );
  return getBase64EncodedWireTransaction(compileTransaction(message));
}
