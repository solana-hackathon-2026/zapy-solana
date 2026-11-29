import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PayPage from "@/app/pay/[id]/page";
import { findPayments } from "@/lib/solana/find";
import { fakeStore, INVOICE_ID, invoice, quote } from "./fake-store";

const mocks = vi.hoisted(() => ({ store: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));
vi.mock("@/lib/checkout/data", () => ({ checkoutStore: mocks.store }));
vi.mock("@/lib/solana/find", () => ({ findPayments: vi.fn() }));
vi.mock("@/components/layout/theme-toggle", () => ({ ThemeToggle: () => null }));
vi.mock("@/app/pay/[id]/pay-ways", () => ({ PayWays: () => "WAYS TO PAY" }));

const open = async (ref?: string, id = INVOICE_ID) =>
  renderToStaticMarkup(
    await PayPage({ params: Promise.resolve({ id }), searchParams: Promise.resolve(ref ? { ref } : {}) }),
  );
const current = () => quote({ expiresAt: new Date(Date.now() + 15 * 60_000) });
const use = (fake: ReturnType<typeof fakeStore>) => (mocks.store.mockReturnValue(fake.store), fake);

beforeEach(() => vi.mocked(findPayments).mockReset().mockResolvedValue([]));

describe("payment page of a stored invoice", () => {
  it("shows the invoice and the ways to pay", async () => {
    use(fakeStore(invoice(), [current()]));
    const html = await open(quote().reference);
    for (const text of ["Invoice 2026-010", "Invoice from Ada", "Design work", "100.00 EUR", "WAYS TO PAY"]) {
      expect(html).toContain(text);
    }
  });

  it.each([undefined, "not-a-quote"])("sends the reference %o to the current quote", async (ref) => {
    use(fakeStore(invoice(), [current()]));
    await expect(open(ref)).rejects.toThrow(`REDIRECT /pay/${INVOICE_ID}?ref=${quote().reference}`);
  });

  it("labels the rate only when the quote used the simulated one", async () => {
    use(fakeStore(invoice(), [current()]));
    expect(await open(quote().reference)).toContain("simulated rate");
    use(fakeStore(invoice(), [{ ...current(), rateSource: "coinbase" }]));
    const real = await open(quote().reference);
    expect(real).toContain("WAYS TO PAY");
    expect(real).not.toContain("simulated rate");
  });

  it("offers a new amount once the quote expired", async () => {
    use(fakeStore(invoice(), [quote({ expiresAt: new Date(0) })]));
    const html = await open(quote().reference);
    expect(html).toContain("This amount has expired");
    expect(html).toContain(`href="/pay/${INVOICE_ID}"`);
    expect(html).not.toContain("WAYS TO PAY");
  });

  it("creates no quote while the freelancer has no wallets", async () => {
    const fake = use(fakeStore(invoice({ freelancer: { ...invoice().freelancer, walletVerifiedAt: null } }), []));
    expect(await open()).toContain("cannot be paid yet");
    expect(fake.quotes).toEqual([]);
  });

  it("shows a paid invoice without asking to pay again", async () => {
    use(fakeStore(invoice({ status: "paid" }), []));
    const html = await open();
    expect(html).toContain("Payment complete");
    expect(html).not.toContain("WAYS TO PAY");
  });

  it.each(["abc", "44444444-4444-4444-4444-444444444444"])("does not find %s", async (id) => {
    use(fakeStore());
    await expect(open(undefined, id)).rejects.toThrow("NOT_FOUND");
  });
});
