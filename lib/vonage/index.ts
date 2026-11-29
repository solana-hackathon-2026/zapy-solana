import "server-only";
import { readConfig, smsStatus as readSmsStatus } from "./config";
import * as verification from "./verification";

export type { SmsStatus } from "./config";
export { type CheckResult, VerifyError } from "./live";
export { type VerificationMode, VerificationUnavailableError } from "./verification";

// Single entry point for phone login, SIM Swap and Messages.
export const mode = () => readConfig(process.env).mode;
export const smsStatus = () => readSmsStatus(process.env);

export const verificationMode = () => verification.verificationMode(process.env);
export const startVerification = (phone: string) => verification.start(process.env, phone);
export const checkVerification = (requestId: string, code: string) =>
  verification.check(process.env, requestId, code);
export const cancelVerification = (requestId: string) =>
  verification.cancel(process.env, requestId);
