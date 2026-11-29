import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PaymentSection, type PaymentInfo } from "@/app/(freelancer)/invoices/payment-section";
import { panelPayment } from "@/lib/checkout/panel";
import { findPayments } from "@/lib/solana/find";
import { fakeStore, invoice, NOW, quote } from "./fake-store";

vi.mock("@/lib/solana/find", () => ({ findPayments: vi.fn() }));
vi.mock("@/lib/checkout/log", () => ({ logCheckoutError: vi.fn() }));

const paidOnChain = () =>
  vi.mocked(findPayments).mockResolvedValue([
    { signature: "a", result: { ok: true }, paidAt: new Date(NOW.getTime() + 60_000) },
  ]);

const check = (fake: ReturnType<typeof fakeStore>, timeoutMs?: number) =>
  panelPayment(() => fake.store, { id: fake.stored.id, status: fake.stored.status }, timeoutMs);

// A block, so the mock is not returned: Vitest would run it as the cleanup step.
beforeEach(() => {
  vi.mocked(findPayments).mockReset().mockResolvedValue([]);
});

describe("payment of an invoice in the panel", () => {
  it("records a payment nobody was watching", async () => {
    paidOnChain();
    const fake = fakeStore();
    expect(await check(fake)).toEqual({ status: "paid", signature: "a", walletsReady: true, checkFailed: false });
    expect(fake.payments).toHaveLength(1);
    expect(fake.stored.status).toBe("paid");
  });

  it("stays open without a payment", async () => {
    expect(await check(fakeStore())).toEqual({ status: "open", walletsReady: true, checkFailed: false });
  });

  it("does not read the chain for a paid invoice and keeps its transaction", async () => {
    const fake = fakeStore(invoice({ status: "paid" }));
    fake.payments.push({ quoteId: "quote-1", signature: "a", status: "confirmed", reviewReason: null });
    expect(await check(fake)).toMatchObject({ status: "paid", signature: "a" });
    expect(findPayments).not.toHaveBeenCalled();
  });

  it("keeps a cancelled invoice cancelled, without reading the chain", async () => {
    const fake = fakeStore(invoice({ status: "void" }));
    fake.payments.push({ quoteId: "quote-1", signature: "a", status: "review", reviewReason: "INVOICE_VOID" });
    const result = await check(fake);
    expect(result.status).toBe("void");
    expect(result.signature).toBeUndefined();
    expect(findPayments).not.toHaveBeenCalled();
  });

  it("reports missing wallets", async () => {
    const fake = fakeStore(invoice({ freelancer: { ...invoice().freelancer, walletVerifiedAt: null } }), []);
    expect(await check(fake)).toMatchObject({ walletsReady: false, checkFailed: false });
  });

  it.each([
    ["fails", () => vi.mocked(findPayments).mockRejectedValue(new Error("429"))],
    ["does not answer in time", () => vi.mocked(findPayments).mockReturnValue(new Promise(() => {}))],
  ])("still answers when the chain %s", async (_name, arrange) => {
    arrange();
    expect(await check(fakeStore(invoice(), [quote()]), 5)).toEqual({
      status: "open",
      walletsReady: true,
      checkFailed: true,
    });
  });

  it("still answers without database access", async () => {
    const broken = () => {
      throw new Error("missing key");
    };
    expect(await panelPayment(broken, { id: invoice().id, status: "open" })).toEqual({
      status: "open",
      walletsReady: true,
      checkFailed: true,
    });
  });
});

describe("payment section", () => {
  const url = "https://zapy.example/pay/1";
  const show = (changes: Partial<PaymentInfo> = {}) =>
    renderToStaticMarkup(
      createElement(PaymentSection, { status: "open", walletsReady: true, checkFailed: false, url, ...changes }),
    );

  it("offers the link of an open invoice", () => {
    const html = show();
    expect(html).toContain(url);
    expect(html).toContain("Copy link");
    expect(html).not.toContain("View transaction");
  });

  it("sends to Settings instead of showing a link without wallets", () => {
    const html = show({ walletsReady: false });
    expect(html).toContain('href="/settings"');
    expect(html).not.toContain(url);
  });

  it.each(["paid", "review"] as const)("links the transaction of a %s invoice, not the payment page", (status) => {
    const html = show({ status, signature: "abc" });
    expect(html).toContain("https://explorer.solana.com/tx/abc?cluster=devnet");
    expect(html).not.toContain(url);
  });

  it("offers no link for a cancelled invoice", () => {
    expect(show({ status: "void" })).not.toContain(url);
  });

  it("says when payments could not be checked", () => {
    expect(show({ checkFailed: true })).toContain("Could not check for payments");
  });
});
