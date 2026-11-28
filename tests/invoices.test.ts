import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InvoiceList } from "@/app/(freelancer)/invoices/invoice-list";
import { parseEuroCents, validateInvoice } from "@/lib/invoices/form";
import { listInvoices } from "@/lib/invoices/sample";

const valid = {
  clientId: "example-studio",
  number: "2026-010",
  description: "Design work",
  amount: "1200,50",
  dueDate: "2026-12-01",
};
const context = { today: "2026-11-28", usedNumbers: ["2026-001"] };

describe("parseEuroCents", () => {
  it("reads euros into integer cents", () => {
    expect(parseEuroCents("1200")).toBe(120_000n);
    expect(parseEuroCents(" 0.1 ")).toBe(10n);
    expect(parseEuroCents("19,99")).toBe(1_999n);
  });

  it.each(["", "-1", "1.234", "1,200.50", "1e3", "abc", ".5"])("rejects %o", (input) => {
    expect(parseEuroCents(input)).toBeNull();
  });
});

describe("validateInvoice", () => {
  it("accepts a complete invoice, with or without a due date", () => {
    expect(validateInvoice(valid, context)).toMatchObject({ ok: true, draft: { amountEurCents: 120_050n } });
    expect(validateInvoice({ ...valid, dueDate: "" }, context)).toMatchObject({ ok: true, draft: { dueDate: null } });
  });

  it.each([
    ["clientId", ""],
    ["number", " "],
    ["number", "2026-001"],
    ["number", "x".repeat(31)],
    ["description", ""],
    ["amount", "0"],
    ["amount", "1000000.01"],
    ["dueDate", "2026-11-27"],
  ])("reports an error on %s for %o", (name, value) => {
    const result = validateInvoice({ ...valid, [name]: value }, context);
    expect(result.ok).toBe(false);
    expect(Object.keys(result.ok ? {} : result.errors)).toEqual([name]);
  });
});

describe("InvoiceList", () => {
  const render = (invoices: Awaited<ReturnType<typeof listInvoices>>) =>
    renderToStaticMarkup(createElement(InvoiceList, { invoices, today: "2026-11-28" }));

  it("shows an empty state with a way to create an invoice", () => {
    const html = render([]);
    expect(html).toContain("No invoices yet");
    expect(html).toContain('href="/invoices/new"');
  });

  it("lists each invoice with its status and a link to its detail", async () => {
    const html = render(await listInvoices());
    for (const text of ["Sent", "Overdue", "Review", "Paid", '/invoices/sample-1"', "€1,234.50"]) {
      expect(html).toContain(text);
    }
  });
});
