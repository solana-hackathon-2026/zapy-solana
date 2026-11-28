// The real EUR to USDC rate. Server only.
import { SIMULATED_RATE, type Rate } from "./simulated";

export * from "./simulated";

// Coinbase's public exchange rates: no key, and the rate arrives as text, so no float is involved.
const COINBASE_URL = "https://api.coinbase.com/v2/exchange-rates?currency=EUR";
const TIMEOUT_MS = 3_000;
// A rate outside these limits is taken as a wrong answer, not charged to a client.
const MIN_RATE_E8 = 80_000_000n;
const MAX_RATE_E8 = 160_000_000n;

/** "1.0931351114" to 109313511n. Digits past the eighth decimal are dropped. Null if not a number. */
export function parseRateE8(text: unknown): bigint | null {
  const match = typeof text === "string" ? /^(\d{1,6})(?:\.(\d+))?$/.exec(text) : null;
  if (!match) return null;
  const [, whole, decimals = ""] = match;
  return BigInt(whole + decimals.slice(0, 8).padEnd(8, "0"));
}

/** The current rate, or the simulated one if it cannot be read. Never throws. */
export async function getRate(): Promise<Rate> {
  try {
    const response = await fetch(COINBASE_URL, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new Error(`status ${response.status}`);
    const body = (await response.json()) as { data?: { rates?: { USDC?: unknown } } } | null;
    const rateE8 = parseRateE8(body?.data?.rates?.USDC);
    if (rateE8 === null || rateE8 < MIN_RATE_E8 || rateE8 > MAX_RATE_E8) throw new Error("unusable rate");
    return { rateE8, source: "coinbase", simulated: false };
  } catch (cause) {
    console.warn(`fx: using the simulated rate (${cause instanceof Error ? cause.message : "unknown error"})`);
    return SIMULATED_RATE;
  }
}
