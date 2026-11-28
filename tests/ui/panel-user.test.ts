import { describe, expect, it } from "vitest";
import { DEMO_PANEL_USER, DEMO_USER } from "@/lib/demo/user";
import { panelUser } from "@/lib/ui/panel-user";

const phone = "+34600123456";

describe("panelUser", () => {
  it("shows the saved name, without any part of the phone", () => {
    expect(panelUser({ displayName: "  Ana Lopez ", phone })).toEqual({ name: "Ana Lopez", detail: "Freelancer" });
  });

  it("shows only the last four digits when there is no name", () => {
    for (const displayName of [null, undefined, "", "   "]) {
      expect(panelUser({ displayName, phone })).toEqual({ name: null, detail: "Phone ending 3456" });
    }
  });

  it("shows no digits of a missing or too short phone", () => {
    for (const value of [null, undefined, "", "1234567"]) {
      expect(panelUser({ phone: value })).toEqual({ name: null, detail: "Freelancer" });
    }
    expect(panelUser()).toEqual({ name: null, detail: "Freelancer" });
  });

  it("keeps the demo user for the public demo", () => {
    expect(DEMO_PANEL_USER).toEqual({ name: DEMO_USER.name, detail: "Freelancer · demo" });
  });
});
