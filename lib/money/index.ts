// All money is handled as integers (bigint). Never use floating point here.

export const USDC_DECIMALS = 6;
/** Exchange rates are USDC per 1 EUR, scaled by 10^8. */
export const RATE_SCALE = 100_000_000n;

/**
 * Converts EUR cents to USDC base units, rounding half up.
 * units = cents / 100 * (rateE8 / 10^8) * 10^6 = cents * rateE8 / 10^4
 */
export function eurCentsToUsdcUnits(eurCents: bigint, rateE8: bigint): bigint {
  if (eurCents <= 0n) throw new RangeError("eurCents must be positive");
  if (rateE8 <= 0n) throw new RangeError("rateE8 must be positive");
  return (eurCents * rateE8 + 5_000n) / 10_000n;
}

export type Split = { totalUnits: bigint; taxUnits: bigint; mainUnits: bigint };

/** tax = floor(total * percent / 100); main = total - tax. */
export function splitPayment(totalUnits: bigint, taxPercent: number): Split {
  if (totalUnits <= 0n) throw new RangeError("totalUnits must be positive");
  if (!Number.isInteger(taxPercent) || taxPercent < 0 || taxPercent > 100) {
    throw new RangeError("taxPercent must be an integer between 0 and 100");
  }
  const taxUnits = (totalUnits * BigInt(taxPercent)) / 100n;
  return { totalUnits, taxUnits, mainUnits: totalUnits - taxUnits };
}

/** Formats an integer amount with a fixed number of decimals, e.g. (1050n, 2) -> "10.50". */
export function formatUnits(units: bigint, decimals: number): string {
  const sign = units < 0n ? "-" : "";
  const digits = (units < 0n ? -units : units).toString().padStart(decimals + 1, "0");
  if (decimals === 0) return sign + digits;
  return `${sign}${digits.slice(0, -decimals)}.${digits.slice(-decimals)}`;
}
