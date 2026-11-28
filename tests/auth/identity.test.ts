import { describe, expect, it } from "vitest";
import {
  accountEmail,
  allowedPrefixes,
  authSecret,
  hashPhone,
  normalizePhone,
} from "@/lib/auth/identity";

const secret = "s".repeat(32);

describe("authSecret", () => {
  it("needs at least 32 characters", () => {
    expect(authSecret({})).toBeNull();
    expect(authSecret({ AUTH_SECRET: "short" })).toBeNull();
    expect(authSecret({ AUTH_SECRET: secret })).toBe(secret);
  });
});

describe("allowedPrefixes", () => {
  it("defaults to Spain", () => {
    expect(allowedPrefixes({})).toEqual(["+34"]);
    expect(allowedPrefixes({ SMS_ALLOWED_PREFIXES: "all, 34" })).toEqual(["+34"]);
  });

  it("reads a comma separated list", () => {
    expect(allowedPrefixes({ SMS_ALLOWED_PREFIXES: "+34, +351" })).toEqual(["+34", "+351"]);
  });
});

describe("normalizePhone", () => {
  it("removes separators", () => {
    expect(normalizePhone(" +34 (600) 123-456 ")).toBe("+34600123456");
  });

  it.each(["600123456", "0034600123456", "+34 600", "+34 600 abc 456", ""])(
    "rejects %j",
    (value) => expect(normalizePhone(value)).toBeNull(),
  );
});

describe("derived values", () => {
  it("depend on the secret and hide the phone", () => {
    const other = "o".repeat(32);
    expect(hashPhone(secret, "+34600123456")).not.toBe(hashPhone(other, "+34600123456"));
    const email = accountEmail(secret, "+34600123456");
    expect(email).toMatch(/^[0-9a-f]{32}@phone\.zapy\.invalid$/);
    expect(email).not.toContain("600123456");
  });
});
