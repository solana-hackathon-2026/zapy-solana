import { describe, expect, it } from "vitest";
import { normalizeWebsite, validateClient } from "@/lib/clients/schema";

const minimal = { name: "Example Studio", country: "de" };

describe("validateClient", () => {
  it("accepts a name and a country, and stores blank fields as null", () => {
    expect(validateClient({ ...minimal, legalName: "  ", email: "" })).toEqual({
      ok: true,
      data: {
        name: "Example Studio",
        country: "DE",
        language: "en",
        legalName: null,
        address: null,
        vatId: null,
        email: null,
        phone: null,
        website: null,
      },
    });
  });

  it("trims and normalizes every field", () => {
    const result = validateClient({
      ...minimal,
      name: "  Example Studio ",
      vatId: " de 123456789 ",
      language: "es",
      email: " billing@example.com ",
      phone: "+49 (30) 1234-5678",
      website: "example.com/about",
    });
    expect(result).toMatchObject({
      ok: true,
      data: {
        name: "Example Studio",
        vatId: "DE 123456789",
        email: "billing@example.com",
        phone: "+493012345678",
        website: "https://example.com/about",
      },
    });
  });

  it("drops keys it does not know, such as an owner", () => {
    const result = validateClient({ ...minimal, freelancer_id: "someone-else", id: "x" });
    expect(result.ok && Object.keys(result.data)).not.toContain("freelancer_id");
    expect(result.ok && Object.keys(result.data)).not.toContain("id");
  });

  it.each([
    ["name", ""],
    ["name", "x".repeat(121)],
    ["name", 5],
    ["country", "ZZ"],
    ["country", "Spain"],
    ["language", "xx"],
    ["legalName", "x".repeat(201)],
    ["legalName", 5],
    ["address", "x".repeat(501)],
    ["vatId", "<script>"],
    ["email", "client@"],
    ["phone", "600000000"],
    ["website", "javascript:alert(1)"],
    ["website", "ftp://example.com"],
    ["website", "https://user:pass@example.com"],
    ["website", "localhost"],
  ])("rejects %s = %o", (field, value) => {
    const result = validateClient({ ...minimal, [field]: value });
    expect(result.ok).toBe(false);
    expect(Object.keys(result.ok ? {} : result.errors)).toEqual([field]);
  });

  it.each([
    ["phone", "600000000", /valid phone number/],
    ["email", "client@", /valid email/],
    ["website", "localhost", /web address/],
    ["vatId", "<script>", /letters, numbers/],
    ["legalName", "x".repeat(201), /200 characters/],
    ["legalName", 5, /Enter text/],
  ])("explains what is wrong with %s = %o", (field, value, message) => {
    const result = validateClient({ ...minimal, [field]: value });
    expect(result.ok ? "" : result.errors[field as "phone"]).toMatch(message);
  });

  it.each([null, undefined, "text", 3])("reports the required fields for %o", (input) => {
    const result = validateClient(input);
    expect(result.ok ? {} : result.errors).toEqual({ name: "Enter the client's name.", country: "Choose a country." });
  });

  it("keeps an explicit http address", () => {
    expect(normalizeWebsite("http://example.com")).toBe("http://example.com/");
  });
});
