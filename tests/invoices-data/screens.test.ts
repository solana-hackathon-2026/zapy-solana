import { createElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Invoice } from "@/lib/invoices/types";

const mocks = vi.hoisted(() => ({ clients: vi.fn(), invoices: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/url", () => ({ getBaseUrl: async () => "https://zapy.example" }));
vi.mock("@/lib/clients/data", () => ({ listClients: mocks.clients }));
vi.mock("@/lib/invoices/data", () => ({ listInvoices: mocks.invoices, invoiceStore: vi.fn() }));

const { InvoiceDetail } = await import("@/app/(freelancer)/invoices/invoice-detail");
const { InvoiceList } = await import("@/app/(freelancer)/invoices/invoice-list");
const { InvoiceForm } = await import("@/app/(freelancer)/invoices/new/invoice-form");
const { default: NewInvoicePage } = await import("@/app/(freelancer)/invoices/new/page");

const invoice: Invoice = {
  id: "33333333-3333-3333-3333-333333333333",
  number: "2026-010",
  clientName: "Example Studio",
  description: "Design work",
  amountEurCents: 120_050n,
  status: "open",
  dueDate: null,
  createdAt: "2026-11-28",
};

describe("invoice detail", () => {
  const detail = async (props: Parameters<typeof InvoiceDetail>[0]) =>
    renderToStaticMarkup(await InvoiceDetail(props));

  it("offers a real invoice its own payment link, never the demo's", async () => {
    const url = `https://zapy.example/pay/${invoice.id}`;
    const payment = { status: "open", walletsReady: true, checkFailed: false, url } as const;
    const html = await detail({ invoice, payment });
    expect(html).toContain(url);
    expect(html).not.toContain("/pay/demo");
  });

  it("keeps the demo payment link in the public demo", async () => {
    expect(await detail({ invoice, base: "/demo" })).toContain("https://zapy.example/pay/demo");
  });
});

describe("invoice list", () => {
  const list = (invoices: Invoice[], base?: "/demo") =>
    renderToStaticMarkup(createElement(InvoiceList, { invoices, today: "2026-11-28", base }));

  it("has one way to create an invoice, with or without invoices", () => {
    for (const html of [list([]), list([invoice])]) {
      expect(html.match(/href="\/invoices\/new"/g)).toHaveLength(1);
    }
  });

  it("cannot create in the public demo", () => {
    const html = list([invoice], "/demo");
    expect(html).not.toContain("/invoices/new");
    expect(html).toContain(`href="/demo/invoices/${invoice.id}"`);
  });
});

describe("new invoice", () => {
  const props = { usedNumbers: [], create: vi.fn(), detailPrefix: "/invoices/", newClientHref: "/clients/new" };

  it("invites to add a client when there is none", () => {
    const html = renderToStaticMarkup(createElement(InvoiceForm, { ...props, clients: [] }));
    expect(html).toContain('href="/clients/new"');
    expect(html).not.toContain("<form");
  });

  it("sends the browser only the id and name of each client", async () => {
    mocks.clients.mockResolvedValue([{ id: "1", name: "Acme Studio", email: "billing@acme.example", vatId: "X1" }]);
    mocks.invoices.mockResolvedValue([invoice]);
    const find = (node: ReactNode): ReactElement<Record<string, unknown>> | undefined => {
      if (Array.isArray(node)) return node.map(find).find(Boolean);
      if (!isValidElement<{ children?: ReactNode }>(node)) return undefined;
      return node.type === InvoiceForm ? (node as ReactElement<Record<string, unknown>>) : find(node.props.children);
    };
    const form = find(await NewInvoicePage());
    expect(form?.props.clients).toEqual([{ id: "1", name: "Acme Studio" }]);
    expect(form?.props.usedNumbers).toEqual(["2026-010"]);
  });
});
