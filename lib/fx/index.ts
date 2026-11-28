export type Rate = { rateE8: bigint; source: string; simulated: boolean };

/**
 * Simulated EUR to USDC rate. The UI must label it as simulated.
 * TODO: fetch a real rate and keep this as the fallback.
 */
export async function getRate(): Promise<Rate> {
  return { rateE8: 110_000_000n, source: "fixed-demo-rate", simulated: true };
}
