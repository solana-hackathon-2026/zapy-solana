import { describe, expect, it } from "vitest";
import { DEMO_USER, initials } from "@/lib/demo/user";

describe("initials", () => {
  it("takes the first letters of the first and last word", () => {
    expect(initials("Michella W.")).toBe("MW");
    expect(initials("ana maria lopez")).toBe("AL");
    expect(initials("Cher")).toBe("C");
    expect(initials("  ")).toBe("?");
  });

  it("gives the demo user two letters", () => {
    expect(initials(DEMO_USER.name)).toHaveLength(2);
  });
});
