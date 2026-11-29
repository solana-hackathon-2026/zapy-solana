import { afterEach, describe, expect, it, vi } from "vitest";
import { DEMO_INVOICE_ID, getPaymentRequest } from "@/lib/payments";

vi.mock("server-only", () => ({}));

const PAYOUT = "So11111111111111111111111111111111111111112";
const TAX = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";

describe("demo payment reference", () => {
  afterEach(() => vi.unstubAllEnvs());

  const load = (reference: string) => {
    vi.stubEnv("DEMO_PAYOUT_WALLET", PAYOUT);
    vi.stubEnv("DEMO_TAX_WALLET", TAX);
    return getPaymentRequest(DEMO_INVOICE_ID, reference);
  };

  it("accepts a reference of its own", async () => {
    expect(await load("11111111111111111111111111111111")).not.toBeNull();
  });

  it.each([PAYOUT, TAX])("refuses a destination wallet", async (wallet) => {
    expect(await load(wallet)).toBeNull();
  });
});
