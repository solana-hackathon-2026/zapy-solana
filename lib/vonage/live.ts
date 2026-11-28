// Vonage Verify v2 over HTTP.
// https://developer.vonage.com/en/api/verify.v2
// Errors carry a kind and a status only: Vonage responses can repeat the phone number.
import type { VonageConfig } from "./config";
import { createToken } from "./jwt";

const BASE_URL = "https://api.nexmo.com/v2/verify";
const TIMEOUT_MS = 10_000;

export const CODE_LENGTH = 6;
export const CODE_LIFETIME_SECONDS = 5 * 60;

export type LiveConfig = Extract<VonageConfig, { mode: "live" }>;

export type VerifyErrorKind =
  /** A verification for this number is already running. */
  "conflict" | "invalid-number" | "rate-limited" | "no-balance" | "service";

export class VerifyError extends Error {
  name = "VerifyError";
  constructor(
    readonly kind: VerifyErrorKind,
    readonly status?: number,
  ) {
    super(`Vonage Verify failed: ${kind}${status ? ` (HTTP ${status})` : ""}`);
  }
}

export type CheckResult = "ok" | "wrong" | "expired";

const kinds: Record<number, VerifyErrorKind> = {
  402: "no-balance",
  409: "conflict",
  422: "invalid-number",
  429: "rate-limited",
};

async function call(config: LiveConfig, method: "POST" | "DELETE", path: string, body?: object) {
  try {
    return await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${createToken(config.applicationId, config.privateKey)}`,
        ...(body && { "Content-Type": "application/json" }),
      },
      body: body && JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new VerifyError("service");
  }
}

/** Sends a code by SMS. `phone` is in E.164 form, with the leading +. Spends balance. */
export async function startLive(config: LiveConfig, phone: string): Promise<{ requestId: string }> {
  const response = await call(config, "POST", "/", {
    brand: "Zapy",
    code_length: CODE_LENGTH,
    channel_timeout: CODE_LIFETIME_SECONDS,
    workflow: [{ channel: "sms", to: phone.replace(/^\+/, "") }],
  });
  if (response.status !== 202) {
    throw new VerifyError(kinds[response.status] ?? "service", response.status);
  }
  const data = (await response.json().catch(() => null)) as { request_id?: unknown } | null;
  if (typeof data?.request_id !== "string") throw new VerifyError("service", response.status);
  return { requestId: data.request_id };
}

export async function checkLive(
  config: LiveConfig,
  requestId: string,
  code: string,
): Promise<CheckResult> {
  const path = `/${encodeURIComponent(requestId)}`;
  const { status } = await call(config, "POST", path, { code });
  if (status === 200) return "ok";
  if (status === 400) return "wrong";
  // 410: too many wrong codes. 404: the request is gone.
  if (status === 404 || status === 410) return "expired";
  throw new VerifyError(status === 429 ? "rate-limited" : "service", status);
}

/** Best effort: Vonage refuses to cancel during the first 30 seconds. */
export async function cancelLive(config: LiveConfig, requestId: string): Promise<boolean> {
  try {
    return (await call(config, "DELETE", `/${encodeURIComponent(requestId)}`)).ok;
  } catch {
    return false;
  }
}
