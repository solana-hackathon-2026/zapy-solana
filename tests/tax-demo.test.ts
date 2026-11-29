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

describe("tax scenarios", async () => {
  const { TAX_COUNTRIES, taxScenario } = await import("@/lib/tax/scenarios");

  it("sets aside each country's share of 1,320 USDC", () => {
    const tax = (c: string) => demoTaxPayments(taxScenario(c).setAsidePercent)[0].taxUnits;
    expect(tax("ES")).toBe(264_000_000n);
    expect(tax("US")).toBe(396_000_000n);
    expect(tax("FR")).toBe(330_000_000n);
  });

  it("falls back to Spain for an unknown country", () => {
    expect(taxScenario(undefined).country).toBe("ES");
    expect(taxScenario("xx").country).toBe("ES");
    expect(TAX_COUNTRIES).toEqual(["ES", "US", "FR"]);
  });
});
