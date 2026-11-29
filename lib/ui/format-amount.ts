import { formatUnits, USDC_DECIMALS } from "@/lib/money";

export type Currency = "EUR" | "MXN" | "USDC";

const DECIMALS: Record<Currency, number> = { EUR: 2, MXN: 2, USDC: USDC_DECIMALS };

/**
 * Formats an integer amount (cents, or USDC base units) for display.
 * The value reaches Intl as a decimal string, so no floating point is involved.
 */
export function formatAmount(units: bigint, currency: Currency, locale = "en-US"): string {
  const value = formatUnits(units, DECIMALS[currency]) as `${number}`;

  // USDC is not an ISO 4217 code, so Intl cannot format it as a currency.
  if (currency === "USDC") {
    const number = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: USDC_DECIMALS,
    }).format(value);
    return `${number} USDC`;
  }

  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(value);
}
