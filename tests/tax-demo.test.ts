import { describe, expect, it } from "vitest";
import { demoTaxPayments, taxTotals } from "@/lib/tax/demo";

describe("tax folder demo data", () => {
  it("splits every payment so tax + your share = received", () => {
    for (const p of demoTaxPayments()) expect(p.taxUnits + p.mainUnits).toBe(p.usdcUnits);
  });

  it("sets aside 20% of 1,200 EUR at 1.10 USDC", () => {
    expect(demoTaxPayments()[0].taxUnits).toBe(264_000_000n); // 1,320 USDC * 20%
  });

  it("adds the totals up", () => {
    const t = taxTotals(demoTaxPayments());
    expect(t.tax + t.kept).toBe(t.received);
  });
});
