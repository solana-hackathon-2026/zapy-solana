// Phone verification: live through Vonage, or simulated on a local machine.
// A failure in live mode never falls back to the simulated mode.
import { randomUUID, timingSafeEqual } from "node:crypto";
import { type Env, readConfig, simulatedCode } from "./config";
import { type CheckResult, cancelLive, checkLive, startLive } from "./live";

const SIMULATED_PREFIX = "simulated-";

export type VerificationMode = "live" | "simulated";

/** Verification cannot run here. Callers must refuse the sign-in. */
export class VerificationUnavailableError extends Error {
  name = "VerificationUnavailableError";
}

function requireSimulatedCode(env: Env): string {
  if (readConfig(env).mode === "live") {
    throw new VerificationUnavailableError("Live credentials are set: nothing is simulated");
  }
  const code = simulatedCode(env);
  if (!code) throw new VerificationUnavailableError("Phone verification is turned off");
  return code;
}

/**
 * Pretends to send a code. Nothing leaves the server.
 * The id is not tied to a phone number: the caller has to keep that link on the server.
 */
export function startSimulated(env: Env): { requestId: string } {
  requireSimulatedCode(env);
  return { requestId: `${SIMULATED_PREFIX}${randomUUID()}` };
}

export function checkSimulated(env: Env, requestId: string, code: string): boolean {
  const expected = Buffer.from(requireSimulatedCode(env));
  const received = Buffer.from(code);
  return (
    requestId.startsWith(SIMULATED_PREFIX) &&
    received.length === expected.length &&
    timingSafeEqual(received, expected)
  );
}

/** The mode in which a code can be verified now. Throws when verification is turned off. */
export function verificationMode(env: Env): VerificationMode {
  if (readConfig(env).mode === "live") return "live";
  requireSimulatedCode(env);
  return "simulated";
}

export async function start(env: Env, phone: string): Promise<{ requestId: string }> {
  const config = readConfig(env);
  return config.mode === "live" ? startLive(config, phone) : startSimulated(env);
}

export async function check(env: Env, requestId: string, code: string): Promise<CheckResult> {
  const config = readConfig(env);
  if (config.mode !== "live") return checkSimulated(env, requestId, code) ? "ok" : "wrong";
  // A simulated request is never sent to Vonage.
  if (requestId.startsWith(SIMULATED_PREFIX)) return "expired";
  return checkLive(config, requestId, code);
}

export async function cancel(env: Env, requestId: string): Promise<boolean> {
  const config = readConfig(env);
  if (config.mode === "live") return cancelLive(config, requestId);
  requireSimulatedCode(env);
  return true;
}
