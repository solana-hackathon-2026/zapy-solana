import { describe, expect, it } from "vitest";
import { eurCentsToUsdcUnits, formatUnits, splitPayment } from "@/lib/money";

describe("money", () => {
  it("converts EUR cents to USDC units, rounding half up", () => {
    expect(eurCentsToUsdcUnits(100n, 110_000_000n)).toBe(1_100_000n);
    expect(eurCentsToUsdcUnits(1n, 100_005_000n)).toBe(10_001n);
    expect(eurCentsToUsdcUnits(1n, 100_004_999n)).toBe(10_000n);
  });

  it("splits with the tax share rounded down and never loses a unit", () => {
    expect(splitPayment(1_000_001n, 20)).toEqual({
      totalUnits: 1_000_001n,
      taxUnits: 200_000n,
      mainUnits: 800_001n,
    });
    for (let percent = 0; percent <= 100; percent++) {
      const split = splitPayment(999_999n, percent);
      expect(split.mainUnits + split.taxUnits).toBe(999_999n);
    }
  });

  it("rejects invalid input", () => {
    expect(() => splitPayment(0n, 20)).toThrow(RangeError);
    expect(() => splitPayment(10n, 20.5)).toThrow(RangeError);
    expect(() => splitPayment(10n, 101)).toThrow(RangeError);
    expect(() => eurCentsToUsdcUnits(-1n, 1n)).toThrow(RangeError);
  });

  it("formats integer amounts", () => {
    expect(formatUnits(5n, 2)).toBe("0.05");
    expect(formatUnits(1_100_000n, 6)).toBe("1.100000");
    expect(formatUnits(-150n, 2)).toBe("-1.50");
  });
});
