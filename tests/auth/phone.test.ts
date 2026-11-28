import { describe, expect, it } from "vitest";
import { fullPhone, prefixOptions } from "@/app/login/phone";
import { normalizePhone } from "@/lib/auth/identity";

describe("fullPhone", () => {
  it("adds the chosen prefix to a national number", () => {
    expect(normalizePhone(fullPhone("+34", "600 000 001"))).toBe("+34600000001");
  });

  it.each(["+33 612 345 678", "0033 612 345 678"])("keeps the prefix of %j", (typed) => {
    expect(normalizePhone(fullPhone("+34", typed))).toBe("+33612345678");
  });

  it("leaves an empty field invalid", () => {
    expect(normalizePhone(fullPhone("+34", ""))).toBeNull();
  });
});

describe("prefixOptions", () => {
  it("names the prefixes it knows", () => {
    expect(prefixOptions(["+34", "+351"])).toEqual([
      { value: "+34", label: "🇪🇸 +34" },
      { value: "+351", label: "+351" },
    ]);
  });
});
