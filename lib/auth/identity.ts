// Phone numbers and the values derived from them. No value read here may be logged.
import { createHmac } from "node:crypto";
import type { Env } from "@/lib/vonage/config";

const MIN_SECRET_LENGTH = 32;
const DEFAULT_PREFIXES = ["+34"];

/** The server secret, or null when it is missing or too short to protect anything. */
export function authSecret(env: Env): string | null {
  const secret = env.AUTH_SECRET?.trim();
  return secret && secret.length >= MIN_SECRET_LENGTH ? secret : null;
}

/** Country prefixes a code may be sent to. Limits what SMS fraud can spend. */
export function allowedPrefixes(env: Env): string[] {
  const prefixes = (env.SMS_ALLOWED_PREFIXES ?? "")
    .split(",")
    .map((prefix) => prefix.trim())
    .filter((prefix) => /^\+\d{1,6}$/.test(prefix));
  return prefixes.length > 0 ? prefixes : DEFAULT_PREFIXES;
}

/** E.164 form (`+34600000000`), or null. Spaces and common separators are accepted. */
export function normalizePhone(input: string): string | null {
  const phone = input.replace(/[\s().-]/g, "");
  return /^\+[1-9]\d{7,14}$/.test(phone) ? phone : null;
}

function keyedHash(secret: string, purpose: "phone" | "ip" | "email", value: string): string {
  return createHmac("sha256", secret).update(`${purpose}:${value}`).digest("hex");
}

export const hashPhone = (secret: string, phone: string) => keyedHash(secret, "phone", phone);
export const hashIp = (secret: string, ip: string) => keyedHash(secret, "ip", ip);

/** Internal account address. It never receives mail. */
export const accountEmail = (secret: string, phone: string) =>
  `${keyedHash(secret, "email", phone).slice(0, 32)}@phone.zapy.invalid`;
