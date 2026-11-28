import { generateKeyPairSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import { readConfig, simulatedCode, smsStatus } from "@/lib/vonage/config";

const pem = { type: "pkcs8", format: "pem" } as const;
const base64 = (text: string | Buffer) => Buffer.from(text).toString("base64");
const rsaKey = base64(
  generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export(pem),
);
const ecKey = base64(
  generateKeyPairSync("ec", { namedCurve: "prime256v1" }).privateKey.export(pem),
);

const credentials = { VONAGE_APPLICATION_ID: "app-id", VONAGE_PRIVATE_KEY_BASE64: rsaKey };
const local = { NODE_ENV: "development", VONAGE_SIMULATED_CODE: "246810" };

describe("readConfig", () => {
  it("is live with an application id and an RSA key", () => {
    expect(readConfig(credentials).mode).toBe("live");
  });

  it("is simulated without credentials, and that is not a problem", () => {
    expect(readConfig({})).toEqual({ mode: "simulated" });
  });

  it.each([
    ["only the id", { VONAGE_APPLICATION_ID: "app-id" }],
    ["only the key", { VONAGE_PRIVATE_KEY_BASE64: rsaKey }],
    ["a key that is not base64 of a key", { ...credentials, VONAGE_PRIVATE_KEY_BASE64: "nope" }],
    ["a key that is not RSA", { ...credentials, VONAGE_PRIVATE_KEY_BASE64: ecKey }],
  ])("reports a problem with %s", (_name, env) => {
    const config = readConfig(env);
    expect(config).toMatchObject({ mode: "simulated", problem: expect.any(String) });
  });

  it("never repeats a value in the problem", () => {
    const config = readConfig({ ...credentials, VONAGE_PRIVATE_KEY_BASE64: "secret-value" });
    expect(JSON.stringify(config)).not.toContain("secret-value");
  });
});

describe("simulatedCode", () => {
  it("returns the chosen code in local development", () => {
    expect(simulatedCode(local)).toBe("246810");
  });

  it.each([
    ["a production build", { ...local, NODE_ENV: "production" }],
    ["an unknown environment", { VONAGE_SIMULATED_CODE: "246810" }],
    ["Vercel", { ...local, VERCEL: "1" }],
    ["no code", { NODE_ENV: "development" }],
    ["a short code", { ...local, VONAGE_SIMULATED_CODE: "1234" }],
    ["a code with letters", { ...local, VONAGE_SIMULATED_CODE: "abcdef" }],
    ["live credentials", { ...local, ...credentials }],
    ["half the credentials", { ...local, VONAGE_APPLICATION_ID: "app-id" }],
  ])("is off with %s", (_name, env) => {
    expect(simulatedCode(env)).toBeNull();
  });
});

describe("smsStatus", () => {
  it.each([
    ["live", credentials],
    ["simulated", local],
    ["unavailable", { ...local, NODE_ENV: "production" }],
    ["misconfigured", { ...local, VONAGE_APPLICATION_ID: "app-id" }],
  ])("is %s", (status, env) => {
    expect(smsStatus(env)).toBe(status);
  });
});
