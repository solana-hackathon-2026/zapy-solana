import { generateKeyPairSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  VerificationUnavailableError,
  checkSimulated,
  startSimulated,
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
    expect(() => startSimulated({ ...local, ...live })).toThrow("not implemented");
  });
});
