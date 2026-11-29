import { describe, expect, it } from "vitest";
import { checkInvoiceInput, isIsoDate } from "@/lib/invoices/input";

const today = "2026-11-28";
const valid = {
  clientId: "22222222-2222-2222-2222-222222222222",
  number: " 2026-010 ",
  description: "Design work",
  amount: "1200,50",
  dueDate: "2026-12-01",
};

describe("checkInvoiceInput", () => {
  it("gives integer cents and trimmed text", () => {
    expect(checkInvoiceInput(valid, today)).toEqual({
      ok: true,
      draft: {
        clientId: valid.clientId,
        number: "2026-010",
        description: "Design work",
        amountEurCents: 120_050n,
        dueDate: "2026-12-01",
      },
    });
  });

  it.each([
    ["clientId", "1 or 1=1"],
    ["number", "x".repeat(5_000)],
    ["description", 7],
    ["amount", 1200.5],
    ["amount", "1,200.50"],
    ["amount", "-1"],
    ["dueDate", "2026-02-30"],
    ["dueDate", "tomorrow"],
    ["dueDate", "2026-11-27"],
  ])("rejects %s = %o", (field, value) => {
    const result = checkInvoiceInput({ ...valid, [field]: value }, today);
    expect(result.ok).toBe(false);
    expect(Object.keys(result.ok ? {} : result.errors)).toEqual([field]);
  });

  it.each([null, "text", undefined])("reports the required fields for %o", (input) => {
    const result = checkInvoiceInput(input, today);
    expect(Object.keys(result.ok ? {} : result.errors).sort()).toEqual(["amount", "clientId", "description", "number"]);
  });

  it("knows which days exist", () => {
    expect([isIsoDate("2028-02-29"), isIsoDate("2026-02-29"), isIsoDate("2026-13-01")]).toEqual([true, false, false]);
  });
});
