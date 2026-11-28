import { describe, expect, it } from "vitest";
import { isActivePath, navItems } from "@/components/layout/nav-items";

describe("isActivePath", () => {
  it("matches the section and its sub pages only", () => {
    expect(isActivePath("/invoices", "/invoices")).toBe(true);
    expect(isActivePath("/invoices/42", "/invoices")).toBe(true);
    expect(isActivePath("/invoices-archive", "/invoices")).toBe(false);
    expect(isActivePath("/clients", "/invoices")).toBe(false);
  });
});

describe("navItems", () => {
  it("lists the six panel sections, with cyan only for taxes", () => {
    expect(navItems.map((item) => item.label)).toEqual([
      "Home",
      "Invoices",
      "Clients",
      "Voice",
      "Taxes",
      "Settings",
    ]);
    expect(navItems.filter((item) => item.tone === "tax").map((item) => item.href)).toEqual(["/taxes"]);
  });
});
