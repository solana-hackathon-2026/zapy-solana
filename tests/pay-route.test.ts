import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/pay/[id]/route";
import { findPayments } from "@/lib/solana/find";
import { buildPaymentTransaction } from "@/lib/solana/build";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/payments", () => ({
  getPaymentRequest: async () => ({ payoutWallet: "payout", taxWallet: "tax" }),
}));
vi.mock("@/lib/solana/find", () => ({ findPayments: vi.fn() }));
vi.mock("@/lib/solana/build", () => ({ buildPaymentTransaction: vi.fn(async () => "tx") }));
vi.mock("@/lib/solana/rpc", () => ({
  getDevnetRpc: async () => ({ getLatestBlockhash: () => ({ send: async () => ({ value: {} }) }) }),
}));
vi.mock("@/lib/url", () => ({ getBaseUrl: async () => "https://zapy.test" }));

const PAYER = "11111111111111111111111111111111";
const underpaid = {
  ok: false,
  code: "MAIN_AMOUNT_MISMATCH",
  mainReceived: 1n,
  taxReceived: 0n,
} as const;

const pay = () =>
  POST(
    new Request("https://zapy.test/api/pay/demo?ref=x", {
      method: "POST",
      body: JSON.stringify({ account: PAYER }),
    }),
    { params: Promise.resolve({ id: "demo" }) },
  );

describe("POST /api/pay/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("prepares a transaction when nothing has been received", async () => {
    vi.mocked(findPayments).mockResolvedValue([]);
    const response = await pay();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ transaction: "tx" });
  });

  it("allows a retry after a transaction that moved no money", async () => {
    vi.mocked(findPayments).mockResolvedValue([
      { signature: "s", result: { ...underpaid, code: "TX_FAILED", mainReceived: 0n }, paidAt: new Date() },
    ]);
    expect((await pay()).status).toBe(200);
  });

  it.each([
    ["ALREADY_PAID", { ok: true } as const],
    ["PAYMENT_IN_REVIEW", underpaid],
  ])("refuses with %s", async (code, result) => {
    vi.mocked(findPayments).mockResolvedValue([{ signature: "s", result, paidAt: new Date() }]);
    const response = await pay();
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code });
    expect(buildPaymentTransaction).not.toHaveBeenCalled();
  });

  it("refuses when earlier payments cannot be checked", async () => {
    vi.mocked(findPayments).mockRejectedValue(new Error("rpc down"));
    const response = await pay();
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ code: "CHECK_UNAVAILABLE" });
    expect(buildPaymentTransaction).not.toHaveBeenCalled();
  });
});
