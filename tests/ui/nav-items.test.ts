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
      "Reminders",
      "Taxes",
      "Settings",
    ]);
    expect(navItems.filter((item) => item.tone === "tax").map((item) => item.href)).toEqual(["/taxes"]);
  });
});

describe("reminders sub tabs", () => {
  it("has a new message page and a message inbox", () => {
    const reminders = navItems.find((item) => item.href === "/reminders");
    expect(reminders?.children?.map((child) => [child.href, child.label])).toEqual([
      ["/reminders", "New message"],
      ["/reminders/inbox", "Message inbox"],
    ]);
  });
});
