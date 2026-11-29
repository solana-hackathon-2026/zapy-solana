// The rate type and the fixed rate. No network here: the public demo imports only this file.

/** EUR to USDC, as an integer scaled by 10^8. */
export type Rate = { rateE8: bigint; source: string; simulated: boolean };

/** 1 EUR = 1.10 USDC. Used by the demo, and when no real rate can be read. The UI must label it. */
export const SIMULATED_RATE: Rate = { rateE8: 110_000_000n, source: "fixed-demo-rate", simulated: true };

/** True for a saved `rate_source` that was not a real rate. */
export const isSimulatedSource = (source: string) => source === SIMULATED_RATE.source;
