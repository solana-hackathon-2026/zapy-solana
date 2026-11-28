import { generateKeyPairSync, verify } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createToken } from "@/lib/vonage/jwt";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const decode = (part: string) => JSON.parse(Buffer.from(part, "base64url").toString());

describe("createToken", () => {
  const token = createToken("app-id", privateKey, 1_000_000_500);
  const [header, payload, signature] = token.split(".");

  it("signs the header and payload with the private key", () => {
    const body = Buffer.from(`${header}.${payload}`);
    expect(verify("RSA-SHA256", body, publicKey, Buffer.from(signature, "base64url"))).toBe(true);
    expect(decode(header)).toEqual({ alg: "RS256", typ: "JWT" });
  });

  it("names the application and expires after five minutes", () => {
    expect(decode(payload)).toMatchObject({
      application_id: "app-id",
      iat: 1_000_000,
      exp: 1_000_300,
    });
  });

  it("gives every token its own id", () => {
    const other = createToken("app-id", privateKey, 1_000_000_500);
    expect(decode(other.split(".")[1]).jti).not.toBe(decode(payload).jti);
  });
});
