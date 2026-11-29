// Signs the token Vonage expects. No relative imports: scripts/check-vonage.mjs loads this file.
import { type KeyObject, randomUUID, sign } from "node:crypto";

const LIFETIME_SECONDS = 5 * 60;

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

/** A short-lived RS256 application token. It is a credential: never log it. */
export function createToken(
  applicationId: string,
  privateKey: KeyObject,
  nowMs: number = Date.now(),
): string {
  const iat = Math.floor(nowMs / 1000);
  const header = encode({ alg: "RS256", typ: "JWT" });
  const payload = encode({
    application_id: applicationId,
    iat,
    exp: iat + LIFETIME_SECONDS,
    jti: randomUUID(),
  });
  const body = `${header}.${payload}`;
  return `${body}.${sign("RSA-SHA256", Buffer.from(body), privateKey).toString("base64url")}`;
}
