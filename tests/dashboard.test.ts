import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { HomeView } from "@/app/(freelancer)/dashboard/home-view";
import { createDashboardStore } from "@/lib/dashboard/store";
import { summarize, type DashboardPayment } from "@/lib/dashboard/summary";
import type { Invoice } from "@/lib/invoices/types";
import { formatAmount } from "@/lib/ui/format-amount";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/url", () => ({ getBaseUrl: async () => "https://zapy.example" }));

const invoice = (status: Invoice["status"], amountEurCents = 10_000n): Invoice => ({
  id: `invoice-${status}`,
  number: "2026-010",
  clientName: "Example Studio",
  description: "Design work",
  amountEurCents,
  status,
  dueDate: null,
  createdAt: "2026-11-28",
});

const payment = (changes: Partial<DashboardPayment> = {}): DashboardPayment => ({
  signature: "abc",
  status: "confirmed",
  mainUnits: 88_000_000n,
  taxUnits: 22_000_000n,
  paidOn: "2026-11-28",
  invoiceId: "invoice-paid",
  invoiceNumber: "2026-010",
  clientName: "Example Studio",
  ...changes,
});

describe("dashboard summary", () => {
  it("adds up invoices by status and leaves out cancelled ones", () => {
    const { totals, invoiceCount } = summarize(
      [invoice("open"), invoice("open", 5n), invoice("paid"), invoice("review"), invoice("void")],
      [],
    );
    expect(invoiceCount).toBe(5);
    expect(totals).toEqual({
      open: { count: 2, eurCents: 10_005n },
      paid: { count: 1, eurCents: 10_000n },
      review: { count: 1, eurCents: 10_000n },
    });
  });

  it("counts only confirmed payments as received and keeps the five newest", () => {
    const payments = ["a", "b", "c", "d", "e", "f"].map((signature) => payment({ signature }));
    payments[0] = payment({ signature: "a", status: "review" });
    const result = summarize([], payments);
    expect(result.receivedUnits).toBe(550_000_000n);
    expect(result.taxUnits).toBe(110_000_000n);
    expect(result.recent.map((item) => item.signature)).toEqual(["a", "b", "c", "d", "e"]);
  });
});

describe("dashboard payments", () => {
  it("reads only the owner's payments, newest first", async () => {
    const row = {
      signature: "abc",
      status: "confirmed",
      main_units: "88000000",
      tax_units: 22_000_000,
      paid_at: "2026-11-28T10:00:00Z",
      payment_requests: { invoices: { id: "invoice-paid", number: "2026-010", clients: { name: "Example Studio" } } },
    };
    const order = vi.fn(async () => ({ data: [row], error: null }));
    const eq = vi.fn(() => ({ order }));
    const db = { from: () => ({ select: () => ({ eq }) }) };
    const store = createDashboardStore(db as never, "owner");
    expect(await store.payments()).toEqual([payment()]);
    expect(eq).toHaveBeenCalledWith("freelancer_id", "owner");
    expect(order).toHaveBeenCalledWith("paid_at", { ascending: false });
  });
});

describe("home screen", () => {
  const show = async (props: Parameters<typeof HomeView>[0]) => renderToStaticMarkup(await HomeView(props));

  it("shows the freelancer's invoices and payments, without the demo invoice", async () => {
    const html = await show({ dashboard: summarize([invoice("paid")], [payment()]) });
    for (const text of [
      "Recent payments",
      formatAmount(110_000_000n, "USDC"),
      formatAmount(22_000_000n, "USDC"),
      "€100.00",
      "/invoices/invoice-paid",
    ]) {
      expect(html).toContain(text);
    }
    expect(html).toContain("https://explorer.solana.com/tx/abc?cluster=devnet");
    expect(html).not.toContain("QR code that opens the pay page");
    expect(html).not.toContain("Opened by client");
  });

  it("invites to create the first invoice", async () => {
    const html = await show({ dashboard: summarize([], []) });
    expect(html).toContain("No invoices yet");
    expect(html).toContain('href="/invoices/new"');
  });

  it("says when there are no payments yet", async () => {
    expect(await show({ dashboard: summarize([invoice("open")], []) })).toContain("No payments recorded yet");
  });

  it("says when the data could not be loaded, without showing zeros", async () => {
    const html = await show({ dashboard: null });
    expect(html).toContain("Your invoices could not be loaded");
    expect(html).not.toContain(formatAmount(0n, "USDC"));
  });

  it("keeps the demo invoice in the public demo", async () => {
    const html = await show({ base: "/demo" });
    expect(html).toContain("QR code that opens the pay page");
    expect(html).toContain("Opened by client");
    expect(html).not.toContain("Recent payments");
  });
});
