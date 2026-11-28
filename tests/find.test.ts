import { beforeEach, describe, expect, it, vi } from "vitest";
import { findPayments } from "@/lib/solana/find";

const rpc = vi.hoisted(() => ({
  getSignaturesForAddress: vi.fn(),
  getAccountInfo: vi.fn(),
  getTransaction: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/solana/rpc", () => ({ getDevnetRpc: async () => rpc }));

const answer = (value: unknown) => ({ send: async () => value });
const SIGNATURE = "1".repeat(64);
const expected = {
  reference: "11111111111111111111111111111111",
  payoutWallet: "payout",
  taxWallet: "tax",
  mainUnits: 1n,
  taxUnits: 1n,
};

describe("findPayments", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rpc.getSignaturesForAddress.mockReturnValue(answer([{ signature: SIGNATURE }]));
    rpc.getAccountInfo.mockReturnValue(answer({ value: null }));
    rpc.getTransaction.mockReturnValue(answer({ meta: null, transaction: { message: { accountKeys: [] } } }));
  });

  it("reads the transactions of a throwaway reference", async () => {
    expect(await findPayments(expected)).toHaveLength(1);
  });

  it("ignores the history of an address that holds an account", async () => {
    rpc.getAccountInfo.mockReturnValue(answer({ value: { lamports: 1n } }));
    expect(await findPayments(expected)).toEqual([]);
    expect(rpc.getTransaction).not.toHaveBeenCalled();
  });

  it("still reads an issued reference that someone sent SOL to", async () => {
    rpc.getAccountInfo.mockReturnValue(answer({ value: { lamports: 1n } }));
    expect(await findPayments(expected, { issuedReference: true })).toHaveLength(1);
  });

  it("dates each payment with its block time", async () => {
    rpc.getTransaction.mockReturnValue(
      answer({ blockTime: 1_700_000_000n, meta: null, transaction: { message: { accountKeys: [] } } }),
    );
    expect((await findPayments(expected))[0].paidAt).toEqual(new Date(1_700_000_000_000));
  });

  it("asks nothing else while there are no transactions", async () => {
    rpc.getSignaturesForAddress.mockReturnValue(answer([]));
    expect(await findPayments(expected)).toEqual([]);
    expect(rpc.getAccountInfo).not.toHaveBeenCalled();
  });
});
