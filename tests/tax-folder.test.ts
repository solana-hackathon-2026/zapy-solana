import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TaxFolder } from "@/app/(freelancer)/taxes/tax-folder";
import { demoTaxPayments } from "@/lib/tax/demo";
import { inQuarter, type Quarter } from "@/lib/tax/quarter";

const now = new Date("2026-11-28T12:00:00Z");

async function render(load: (q: Quarter, pct: number) => Promise<ReturnType<typeof demoTaxPayments>>, quarter?: string) {
  const element = await TaxFolder({ searchParams: Promise.resolve({ quarter }), demo: true, load, now });
  return renderToStaticMarkup(element);
}

const sample = async (q: Quarter, pct: number) => demoTaxPayments(pct).filter((p) => inQuarter(p.paidAt, q));

describe("tax folder screen", () => {
  it("lets you pick a quarter and download that quarter's CSV", async () => {
    const html = await render(sample, "2026-Q3");
    expect(html).toContain('aria-label="Quarter"');
    expect(html).toContain('download="zapy-tax-folder-2026-Q3.csv"');
    expect(html).toContain("Q3 2026 CSV for your accountant");
  });

  it("says it is not a tax return or tax advice", async () => {
    const html = await render(sample);
    expect(html).toContain("not a tax return and not tax advice");
  });

  it("shows an empty state and no CSV when the quarter has no payments", async () => {
    const html = await render(sample, "2026-Q1");
    expect(html).toContain("No payments in Q1 2026");
    expect(html).not.toContain("download=");
  });

  it("shows an error state and no CSV when loading fails", async () => {
    const html = await render(async () => {
      throw new Error("database down");
    });
    expect(html).toContain('role="alert"');
    expect(html).toContain("Could not load Q4 2026");
    expect(html).not.toContain("download=");
  });
});
