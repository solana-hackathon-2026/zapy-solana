import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { demoSetupProblem } = await import("@/lib/payments");

const A = "11111111111111111111111111111111";
const B = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";

describe("demoSetupProblem", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is fine with two different valid wallets", () => {
    vi.stubEnv("DEMO_PAYOUT_WALLET", A);
    vi.stubEnv("DEMO_TAX_WALLET", B);
    expect(demoSetupProblem()).toBeNull();
  });

  it("explains missing, invalid and identical wallets", () => {
    vi.stubEnv("DEMO_PAYOUT_WALLET", "");
    vi.stubEnv("DEMO_TAX_WALLET", B);
    expect(demoSetupProblem()).toMatch(/not both set/);
    vi.stubEnv("DEMO_PAYOUT_WALLET", "not-an-address");
    expect(demoSetupProblem()).toMatch(/DEMO_PAYOUT_WALLET.*not a valid/);
    vi.stubEnv("DEMO_PAYOUT_WALLET", B);
    expect(demoSetupProblem()).toMatch(/two different/);
  });
});

describe("demoInvoiceAmounts", () => {
  it("is the €1 demo invoice with 20% set aside for tax", async () => {
    const { demoInvoiceAmounts } = await import("@/lib/payments");
    const amounts = await demoInvoiceAmounts();
    expect(amounts.eurCents).toBe(100n);
    expect(amounts.taxUnits * 5n).toBe(amounts.totalUnits);
    expect(amounts.mainUnits + amounts.taxUnits).toBe(amounts.totalUnits);
  });
});
