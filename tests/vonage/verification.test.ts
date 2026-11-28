import { generateKeyPairSync } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  VerificationUnavailableError,
  check,
  checkSimulated,
  start,
  startSimulated,
  verificationMode,
} from "@/lib/vonage/verification";

const local = { NODE_ENV: "development", VONAGE_SIMULATED_CODE: "246810" };
const deployed = { ...local, NODE_ENV: "production" };
const live = {
  VONAGE_APPLICATION_ID: "app-id",
  VONAGE_PRIVATE_KEY_BASE64: Buffer.from(
    generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({
      type: "pkcs8",
      format: "pem",
    }),
  ).toString("base64"),
};

afterEach(() => vi.unstubAllGlobals());

describe("simulated verification", () => {
  it("accepts only the chosen code", () => {
    const { requestId } = startSimulated(local);
    expect(checkSimulated(local, requestId, "246810")).toBe(true);
    expect(checkSimulated(local, requestId, "000000")).toBe(false);
    expect(checkSimulated(local, requestId, "2468100")).toBe(false);
  });

  it("rejects a request id it did not issue", () => {
    expect(checkSimulated(local, "something-else", "246810")).toBe(false);
  });

  it("refuses to start or check on a deployed site", () => {
    expect(() => startSimulated(deployed)).toThrow(VerificationUnavailableError);
    expect(() => checkSimulated(deployed, "simulated-x", "246810")).toThrow(
      VerificationUnavailableError,
    );
  });

  it("does not stand in for live verification", () => {
    expect(() => startSimulated({ ...local, ...live })).toThrow(VerificationUnavailableError);
  });
});

describe("verification", () => {
  it.each([
    ["a production build", deployed],
    ["Vercel", { ...local, VERCEL: "1" }],
    ["one missing credential", { ...local, VONAGE_APPLICATION_ID: "app-id" }],
  ])("is turned off on %s", async (_name, env) => {
    expect(() => verificationMode(env)).toThrow(VerificationUnavailableError);
    await expect(start(env, "+34600000000")).rejects.toThrow(VerificationUnavailableError);
    await expect(check(env, "simulated-x", "246810")).rejects.toThrow(
      VerificationUnavailableError,
    );
  });

  it("never falls back to the simulated code when Vonage fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
    const env = { ...local, ...live };
    expect(verificationMode(env)).toBe("live");
    await expect(start(env, "+34600000000")).rejects.toThrow("service");
    await expect(check(env, "real-id", "246810")).rejects.toThrow("service");
  });

  it("does not send a simulated request to Vonage", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect(await check({ ...local, ...live }, "simulated-x", "246810")).toBe("expired");
    expect(fetch).not.toHaveBeenCalled();
  });
});
