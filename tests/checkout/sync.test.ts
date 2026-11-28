import { beforeEach, describe, expect, it, vi } from "vitest";
import { invoiceState, recordPayments } from "@/lib/checkout/sync";
import { findPayments } from "@/lib/solana/find";
import type { VerifyResult } from "@/lib/solana/verify";
import { fakeStore, invoice, NOW, quote } from "./fake-store";

vi.mock("@/lib/solana/find", () => ({ findPayments: vi.fn() }));

const good: VerifyResult = { ok: true };
const short: VerifyResult = { ok: false, code: "MAIN_AMOUNT_MISMATCH", mainReceived: 1n, taxReceived: 0n };
const nothing: VerifyResult = { ok: false, code: "TX_FAILED", mainReceived: 0n, taxReceived: 0n };

const chain = (...payments: { signature: string; result?: VerifyResult; minutes?: number }[]) =>
  vi.mocked(findPayments).mockResolvedValue(
    payments.map(({ signature, result = good, minutes = 1 }) => ({
      signature,
      result,
      paidAt: new Date(NOW.getTime() + minutes * 60_000),
    })),
  );

const run = async (fake: ReturnType<typeof fakeStore>) => {
  const current = (await fake.store.invoice(fake.stored.id))!;
  await recordPayments(fake.store, current, fake.quotes);
  return invoiceState(fake.store, current);
};

describe("recording payments", () => {
  beforeEach(() => vi.mocked(findPayments).mockReset());

  it("stays pending without money", async () => {
    chain({ signature: "a", result: nothing });
    const fake = fakeStore();
    expect((await run(fake)).state).toEqual({ status: "pending" });
    expect(fake.payments).toEqual([]);
  });

  it("saves a good payment once and marks the invoice paid", async () => {
    chain({ signature: "a" });
    const fake = fakeStore();
    await run(fake);
    expect(await run(fake)).toEqual({ state: { status: "paid", signature: "a" }, quoteId: "quote-1" });
    expect(fake.payments).toHaveLength(1);
    expect(fake.payments[0]).toMatchObject({ status: "confirmed", reviewReason: null, mainUnits: 88_000_000n });
    expect(fake.stored.status).toBe("paid");
  });

  it("looks the reference up as one the server issued", async () => {
    chain();
    await run(fakeStore());
    expect(findPayments).toHaveBeenCalledWith(expect.anything(), { issuedReference: true });
  });

  it.each([
    ["QUOTE_EXPIRED", { signature: "a", minutes: 16 }],
    ["MAIN_AMOUNT_MISMATCH", { signature: "a", result: short }],
  ])("keeps a payment in review: %s", async (reason, payment) => {
    chain(payment);
    const fake = fakeStore();
    expect((await run(fake)).state).toEqual({ status: "review", signature: "a", code: reason });
    expect(fake.stored.status).toBe("review");
  });

  it("confirms the oldest payment and reviews the second", async () => {
    chain({ signature: "second", minutes: 2 }, { signature: "first", minutes: 1 });
    const fake = fakeStore();
    expect((await run(fake)).state).toEqual({ status: "paid", signature: "first" });
    expect(fake.payments[1]).toMatchObject({ signature: "second", status: "review", reviewReason: "ALREADY_PAID" });
  });

  it("reviews a payment when another request confirmed one meanwhile", async () => {
    chain({ signature: "b" });
    const fake = fakeStore();
    const record = fake.store.record;
    let first = true;
    fake.store.record = async (stored, payment) => {
      if (!first) return record(stored, payment);
      first = false;
      await record(stored, { ...payment, signature: "a" });
      return "already_confirmed";
    };
    await run(fake);
    expect(fake.payments[1]).toMatchObject({ signature: "b", status: "review", reviewReason: "ALREADY_PAID" });
  });

  it("reviews money sent to a cancelled invoice and keeps it cancelled", async () => {
    chain({ signature: "a" });
    const fake = fakeStore(invoice({ status: "void" }), [quote()]);
    expect((await run(fake)).state).toMatchObject({ status: "review", code: "INVOICE_VOID" });
    expect(fake.stored.status).toBe("void");
  });

  it("repairs the status of an invoice whose payment was saved but not applied", async () => {
    chain({ signature: "a" });
    const fake = fakeStore();
    const setStatus = fake.store.setStatus;
    fake.store.setStatus = async () => {
      throw new Error("database down");
    };
    await expect(run(fake)).rejects.toThrow();
    fake.store.setStatus = setStatus;
    await run(fake);
    expect(fake.stored.status).toBe("paid");
  });
});
