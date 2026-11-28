import "server-only";
import { readConfig, smsStatus as readSmsStatus } from "./config";
import { checkSimulated, startSimulated } from "./verification";

export type { SmsStatus } from "./config";
export { VerificationUnavailableError } from "./verification";

// Single entry point for phone login, SIM Swap and Messages.
// Only simulated behaviour may exist until the live calls are implemented.
export const mode = () => readConfig(process.env).mode;
export const smsStatus = () => readSmsStatus(process.env);

export const startVerification = async () => startSimulated(process.env);
export const checkVerification = async (requestId: string, code: string) =>
  checkSimulated(process.env, requestId, code);
