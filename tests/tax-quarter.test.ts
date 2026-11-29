import { describe, expect, it } from "vitest";
import { demoTaxPayments } from "@/lib/tax/demo";
import { inQuarter, parseQuarter, quarterKey, quarterRange, recentQuarters } from "@/lib/tax/quarter";
import { createTaxStore } from "@/lib/tax/store";

const Q1 = { year: 2026, q: 1 } as const;
const Q2 = { year: 2026, q: 2 } as const;

describe("quarters", () => {
  it("uses half-open UTC ranges", () => {
    expect(quarterRange(Q1)).toEqual({ start: "2026-01-01T00:00:00.000Z", end: "2026-04-01T00:00:00.000Z" });
    expect(quarterRange({ year: 2026, q: 4 }).end).toBe("2027-01-01T00:00:00.000Z");
  });

  it("puts the last second of March in Q1 and midnight of 1 April in Q2", () => {
    expect(inQuarter("2026-03-31T23:59:59.999Z", Q1)).toBe(true);
    expect(inQuarter("2026-03-31T23:59:59.999Z", Q2)).toBe(false);
    expect(inQuarter("2026-04-01T00:00:00Z", Q1)).toBe(false);
    expect(inQuarter("2026-04-01T00:00:00Z", Q2)).toBe(true);
  });

  it("does not depend on the server's time zone", () => {
    // 1 April 01:30 in Madrid is still 31 March in UTC.
    expect(inQuarter("2026-04-01T01:30:00+02:00", Q1)).toBe(true);
    expect(inQuarter("2026-03-31", Q1)).toBe(true);
    expect(inQuarter("2026-04-01", Q2)).toBe(true);
    expect(inQuarter("not a date", Q1)).toBe(false);
  });

  it("reads the quarter from the address and falls back to the current one", () => {
    const now = new Date("2026-11-28T12:00:00Z");
    expect(parseQuarter("2026-Q3", now)).toEqual({ year: 2026, q: 3 });
    expect(parseQuarter("2026-Q5", now)).toEqual({ year: 2026, q: 4 });
    expect(parseQuarter(undefined, now)).toEqual({ year: 2026, q: 4 });
    expect(recentQuarters(new Date("2026-02-01T00:00:00Z")).map(quarterKey)).toEqual([
      "2026-Q1",
      "2025-Q4",
      "2025-Q3",
      "2025-Q2",
    ]);
  });

  it("splits the demo payments into Q3 and Q4", () => {
    const all = demoTaxPayments();
    const q3 = all.filter((p) => inQuarter(p.paidAt, { year: 2026, q: 3 }));
    const q4 = all.filter((p) => inQuarter(p.paidAt, { year: 2026, q: 4 }));
    expect(q3.map((p) => p.invoice)).toContain("INV-2026-009"); // 30 September
    expect(q4.map((p) => p.invoice)).not.toContain("INV-2026-009");
    expect(q3.length + q4.length).toBe(all.length);
  });
});

describe("tax store", () => {
  it("only asks for the signed-in freelancer's confirmed payments in the quarter", async () => {
    const calls: Array<[string, ...unknown[]]> = [];
    const row = {
      signature: "sig",
      main_units: "880000",
      tax_units: 220000,
      amount_eur_cents: 100,
      rate_e8: "110000000",
      paid_at: "2026-11-27T10:00:00+00:00",
      payment_requests: { invoices: { number: "2026-001", clients: { name: "Example Studio", country: "ES" } } },
    };
    const query: Record<string, (...args: unknown[]) => unknown> = {};
    for (const method of ["select", "eq", "gte", "lt"]) {
      query[method] = (...args: unknown[]) => {
        calls.push([method, ...args]);
        return query;
      };
    }
    query.order = async () => ({ data: [row], error: null });
    const supabase = { from: (table: string) => (calls.push(["from", table]), query) };

    const rows = await createTaxStore(supabase as never, "freelancer-1").listQuarter({ year: 2026, q: 4 });

    expect(calls).toContainEqual(["from", "payments"]);
    expect(calls).toContainEqual(["eq", "freelancer_id", "freelancer-1"]);
    expect(calls).toContainEqual(["eq", "status", "confirmed"]);
    expect(calls).toContainEqual(["gte", "paid_at", "2026-10-01T00:00:00.000Z"]);
    expect(calls).toContainEqual(["lt", "paid_at", "2027-01-01T00:00:00.000Z"]);
    expect(rows[0]).toMatchObject({ client: "Example Studio", invoice: "2026-001", usdcUnits: 1_100_000n, taxUnits: 220_000n });
  });
});
