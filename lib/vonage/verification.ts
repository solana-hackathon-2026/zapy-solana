// Phone verification. Only the simulated side exists: the live calls are not implemented yet.
import { randomUUID, timingSafeEqual } from "node:crypto";
import { type Env, readConfig, simulatedCode } from "./config";

const SIMULATED_PREFIX = "simulated-";

/** Verification cannot run here. Callers must refuse the sign-in. */
export class VerificationUnavailableError extends Error {
  name = "VerificationUnavailableError";
}

function requireSimulatedCode(env: Env): string {
  if (readConfig(env).mode === "live") {
    throw new VerificationUnavailableError("Live verification is not implemented yet");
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
