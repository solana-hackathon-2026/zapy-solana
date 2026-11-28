// Reads the Vonage settings. No relative imports: scripts/check-vonage.mjs loads this file.
import { createPrivateKey, type KeyObject } from "node:crypto";

export type Env = Record<string, string | undefined>;

export type VonageConfig =
  | { mode: "live"; applicationId: string; privateKey: KeyObject }
  /** `problem` is set when the credentials are present but unusable. It never holds a value. */
  | { mode: "simulated"; problem?: string };

/** What the interface may say about text messages. */
export type SmsStatus = "live" | "simulated" | "unavailable" | "misconfigured";

function parsePrivateKey(base64: string): KeyObject | null {
  try {
    const key = createPrivateKey(Buffer.from(base64, "base64").toString("utf8"));
    return key.asymmetricKeyType === "rsa" ? key : null;
  } catch {
    return null;
  }
}

export function readConfig(env: Env): VonageConfig {
  const applicationId = env.VONAGE_APPLICATION_ID?.trim();
  const encodedKey = env.VONAGE_PRIVATE_KEY_BASE64?.trim();

  if (!applicationId && !encodedKey) return { mode: "simulated" };
  if (!applicationId) return { mode: "simulated", problem: "VONAGE_APPLICATION_ID is missing" };
  if (!encodedKey) return { mode: "simulated", problem: "VONAGE_PRIVATE_KEY_BASE64 is missing" };

  const privateKey = parsePrivateKey(encodedKey);
  if (!privateKey) {
    return {
      mode: "simulated",
      problem: "VONAGE_PRIVATE_KEY_BASE64 is not the base64 of an RSA private key",
    };
  }
  return { mode: "live", applicationId, privateKey };
}

/**
 * The only code the simulated mode accepts, or null when nobody may sign in with it.
 * Fails closed: it needs `next dev`, outside Vercel, with no Vonage credentials at all, and a
 * code chosen by whoever runs the app, because a dev server can be reached through a tunnel.
 */
export function simulatedCode(env: Env): string | null {
  if (env.NODE_ENV !== "development" || env.VERCEL) return null;
  const config = readConfig(env);
  if (config.mode !== "simulated" || config.problem) return null;
  const code = env.VONAGE_SIMULATED_CODE?.trim();
  return code && /^\d{6,10}$/.test(code) ? code : null;
}

export function smsStatus(env: Env): SmsStatus {
  const config = readConfig(env);
  if (config.mode === "live") return "live";
  if (config.problem) return "misconfigured";
  return simulatedCode(env) ? "simulated" : "unavailable";
}
