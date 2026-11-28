import { describe, expect, it } from "vitest";
import { invoiceStatusStyles, toDisplayStatus } from "@/lib/ui/invoice-status";

const today = "2026-11-28";

describe("toDisplayStatus", () => {
  it("shows an open invoice as sent until its due date has passed", () => {
    expect(toDisplayStatus("open", null, today)).toBe("sent");
    expect(toDisplayStatus("open", today, today)).toBe("sent");
    expect(toDisplayStatus("open", "2026-11-27", today)).toBe("overdue");
  });

  it("never marks a closed invoice as overdue", () => {
    for (const status of ["paid", "review", "void"] as const) {
      expect(toDisplayStatus(status, "2020-01-01", today)).toBe(status);
    }
  });
});

describe("invoiceStatusStyles", () => {
  it("maps each status to a label and a badge tone", () => {
    expect(invoiceStatusStyles).toEqual({
      draft: { label: "Draft", tone: "neutral" },
      sent: { label: "Sent", tone: "info" },
      paid: { label: "Paid", tone: "success" },
      overdue: { label: "Overdue", tone: "danger" },
      review: { label: "Review", tone: "warning" },
      void: { label: "Void", tone: "neutral" },
    });
  });
});
