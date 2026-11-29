import { describe, expect, it } from "vitest";
import { formatAmount } from "@/lib/ui/format-amount";

describe("formatAmount", () => {
  it("formats EUR and MXN from cents", () => {
    expect(formatAmount(123_450n, "EUR")).toBe("€1,234.50");
    expect(formatAmount(5n, "EUR")).toBe("€0.05");
    expect(formatAmount(2_499_900n, "MXN")).toBe("MX$24,999.00");
  });

  it("formats USDC from base units, keeping two to six decimals", () => {
    expect(formatAmount(1_500_000n, "USDC")).toBe("1.50 USDC");
    expect(formatAmount(1_234_567_890n, "USDC")).toBe("1,234.56789 USDC");
    expect(formatAmount(1n, "USDC")).toBe("0.000001 USDC");
  });

  it("does not lose precision on large or negative amounts", () => {
    expect(formatAmount(9_007_199_254_740_993n, "EUR")).toBe("€90,071,992,547,409.93");
    expect(formatAmount(-1_050n, "EUR")).toBe("-€10.50");
  });

  it("accepts another locale", () => {
    expect(formatAmount(123_450n, "EUR", "de-DE")).toBe("1.234,50 €");
  });
});
