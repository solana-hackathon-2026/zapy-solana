import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/pay/[id]/route";
import { GET as verify } from "@/app/api/verify/route";
import { buildCheckoutTransaction } from "@/lib/solana/checkout";
import { findPayments } from "@/lib/solana/find";
import { fakeStore, INVOICE_ID, quote } from "./fake-store";

const mocks = vi.hoisted(() => ({ store: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/checkout/data", () => ({ checkoutStore: mocks.store }));
vi.mock("@/lib/solana/find", () => ({ findPayments: vi.fn() }));
vi.mock("@/lib/solana/checkout", () => ({ buildCheckoutTransaction: vi.fn(async () => "tx") }));
vi.mock("@/lib/solana/rpc", () => ({
  getDevnetRpc: async () => ({ getLatestBlockhash: () => ({ send: async () => ({ value: {} }) }) }),
}));
vi.mock("@/lib/url", () => ({ getBaseUrl: async () => "https://zapy.test" }));

const PAYER = "Vote111111111111111111111111111111111111111";
const later = () => new Date(Date.now() + 15 * 60_000);
const current = () => quote({ expiresAt: later() });

const pay = (reference = quote().reference) =>
  POST(
    new Request(`https://zapy.test/api/pay/${INVOICE_ID}?ref=${reference}`, {
      method: "POST",
      body: JSON.stringify({ account: PAYER }),
    }),
    { params: Promise.resolve({ id: INVOICE_ID }) },
  );
const check = (reference = quote().reference) =>
  verify(new Request(`https://zapy.test/api/verify?invoice=${INVOICE_ID}&ref=${reference}`));

const use = (fake: ReturnType<typeof fakeStore>) => (mocks.store.mockReturnValue(fake.store), fake);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(findPayments).mockResolvedValue([]);
});

describe("paying a stored invoice", () => {
  it("builds the transaction from the saved quote", async () => {
    use(fakeStore(undefined, [current()]));
    expect((await pay()).status).toBe(200);
    expect(buildCheckoutTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        invoiceId: INVOICE_ID,
        payer: PAYER,
        mainUnits: 88_000_000n,
        taxUnits: 22_000_000n,
        taxPercent: 20,
        reference: quote().reference,
      }),
    );
  });

  it("refuses a reference that is not the invoice's", async () => {
    use(fakeStore(undefined, [current()]));
    expect((await pay(PAYER)).status).toBe(404);
    expect(buildCheckoutTransaction).not.toHaveBeenCalled();
  });

  it("refuses when an older quote of the invoice was already paid", async () => {
    const old = quote({ id: "quote-0", reference: PAYER });
    use(fakeStore(undefined, [current(), old]));
    vi.mocked(findPayments).mockImplementation(async (expected) =>
      expected.reference === old.reference ? [{ signature: "a", result: { ok: true }, paidAt: new Date(0) }] : [],
    );
    const response = await pay();
    expect(await response.json()).toMatchObject({ code: "ALREADY_PAID" });
    expect(buildCheckoutTransaction).not.toHaveBeenCalled();
  });

  it("refuses an expired quote", async () => {
    use(fakeStore(undefined, [quote({ expiresAt: new Date(0) })]));
    expect(await (await pay()).json()).toMatchObject({ code: "QUOTE_EXPIRED" });
    expect(buildCheckoutTransaction).not.toHaveBeenCalled();
  });

  it("refuses when earlier payments cannot be checked", async () => {
    use(fakeStore(undefined, [current()]));
    vi.mocked(findPayments).mockRejectedValue(new Error("rpc down"));
    expect((await pay()).status).toBe(502);
    expect(buildCheckoutTransaction).not.toHaveBeenCalled();
  });
});

describe("checking a stored invoice", () => {
  // Found while testing #2: another account of a past payment answered "paid".
  it("does not accept a reference the server did not save", async () => {
    use(fakeStore(undefined, [current()]));
    expect((await check(PAYER)).status).toBe(404);
    expect(findPayments).not.toHaveBeenCalled();
  });

  it("records the payment and answers paid", async () => {
    const fake = use(fakeStore(undefined, [current()]));
    vi.mocked(findPayments).mockResolvedValue([{ signature: "a", result: { ok: true }, paidAt: new Date() }]);
    expect(await (await check()).json()).toEqual({ status: "paid", signature: "a" });
    expect(fake.stored.status).toBe("paid");
  });

  it("answers expired when the quote ran out without a payment", async () => {
    use(fakeStore(undefined, [quote({ expiresAt: new Date(0) })]));
    expect(await (await check()).json()).toEqual({ status: "expired" });
  });
});
