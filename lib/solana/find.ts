import "server-only";
import { signature as toSignature, type Address } from "@solana/kit";
import { getDevnetRpc } from "./rpc";
import { verifyPayment, type ChainTransaction, type ExpectedPayment } from "./verify";

/**
 * Looks up every transaction carrying the reference and verifies each one.
 * `issuedReference`: the server generated and stored the reference, so it did not come from
 * the visitor.
 */
export async function findPayments(expected: ExpectedPayment, { issuedReference = false } = {}) {
  const rpc = await getDevnetRpc();
  const found = await rpc
    .getSignaturesForAddress(expected.reference as Address, { commitment: "confirmed", limit: 20 })
    .send();
  if (found.length === 0) return [];

  // A real reference is a throwaway address that never holds an account. A wallet, token
  // account or mint does, and its history would pass off other payments as this one.
  // Skipped for issued references: anyone could send SOL to one and hide its payment.
  if (!issuedReference) {
    const { value: account } = await rpc
      .getAccountInfo(expected.reference as Address, { commitment: "confirmed", encoding: "base64" })
      .send();
    if (account !== null) return [];
  }

  const payments = [];
  for (const entry of found) {
    const tx = await rpc
      .getTransaction(toSignature(entry.signature), {
        commitment: "confirmed",
        encoding: "jsonParsed",
        maxSupportedTransactionVersion: 0,
      })
      .send();
    if (!tx) continue;
    payments.push({
      signature: entry.signature as string,
      result: verifyPayment(tx as unknown as ChainTransaction, expected),
      // A confirmed transaction has a block time; without one, now is the latest it can be.
      paidAt: tx.blockTime ? new Date(Number(tx.blockTime) * 1000) : new Date(),
    });
  }
  return payments;
}
