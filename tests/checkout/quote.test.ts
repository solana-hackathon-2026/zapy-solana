import { describe, expect, it, vi } from "vitest";
import { getQuote, isCurrent, readyWallets } from "@/lib/checkout/quote";
import { fakeStore, invoice, NOW, PAYOUT, quote } from "./fake-store";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/fx", () => ({
  getRate: async () => ({ rateE8: 110_000_000n, source: "fixed-demo-rate", simulated: true }),
}));

const wallets = readyWallets(invoice())!;

describe("wallets", () => {
  it.each([
    ["no payout wallet", { payoutWallet: null }],
    ["no tax wallet", { taxWallet: null }],
    ["not verified", { walletVerifiedAt: null }],
    ["the same wallet twice", { taxWallet: PAYOUT }],
  ])("are not ready with %s", (_name, changes) => {
    expect(readyWallets(invoice({ freelancer: { ...invoice().freelancer, ...changes } }))).toBeNull();
  });
});

describe("quotes", () => {
  it("creates one for 15 minutes with the exact split", async () => {
    const fake = fakeStore(invoice(), []);
    const created = await getQuote(fake.store, invoice(), [], wallets, NOW);
    expect(created).toMatchObject({ totalUnits: 110_000_000n, mainUnits: 88_000_000n, taxUnits: 22_000_000n });
    expect(created.expiresAt).toEqual(new Date(NOW.getTime() + 15 * 60_000));
    expect(created.reference).not.toBe(quote().reference);
  });

  it("reuses a current quote", async () => {
    const fake = fakeStore();
    expect(await getQuote(fake.store, invoice(), fake.quotes, wallets, NOW)).toEqual(quote());
    expect(fake.quotes).toHaveLength(1);
  });

  it.each([
    ["it is about to expire", { expiresAt: new Date(NOW.getTime() + 60_000) }],
    ["the amount changed", { amountEurCents: 1n }],
    ["a wallet changed", { payoutWallet: "11111111111111111111111111111111" }],
    ["the tax share changed", { mainUnits: 99_000_000n, taxUnits: 11_000_000n }],
  ])("is not current when %s", (_name, changes) => {
    expect(isCurrent(quote(changes), invoice(), wallets, NOW)).toBe(false);
  });
});
