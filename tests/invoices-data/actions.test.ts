import { beforeEach, describe, expect, it, vi } from "vitest";

const ME = "11111111-1111-1111-1111-111111111111";
const ID = "33333333-3333-3333-3333-333333333333";
const row = {
  id: ID,
  number: "2026-010",
  description: "Design work",
  amount_eur_cents: 120050,
  status: "open",
  due_date: null,
  created_at: "2026-11-28T10:00:00Z",
  clients: { name: "Example Studio" },
};

/** Records each query and answers with `answer`, like a Supabase query builder. */
let answer: { data: unknown; error: unknown };
let calls: unknown[][];
const builder: Record<string, unknown> = new Proxy(
  {},
  {
    get: (_target, method: string) =>
      method === "then"
        ? (resolve: (value: unknown) => void) => resolve(answer)
        : (...args: unknown[]) => {
            calls.push([method, ...args]);
            return builder;
          },
  },
);

const mocks = vi.hoisted(() => ({ require: vi.fn(), revalidate: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("@/lib/auth/session", () => ({ requireFreelancer: mocks.require }));
vi.mock("@/lib/supabase/server", () => ({
  createSessionClient: async () => ({ from: (table: string) => (calls.push(["from", table]), builder) }),
}));

const { createInvoiceAction } = await import("@/app/(freelancer)/invoices/actions");
const { getInvoice, listInvoices } = await import("@/lib/invoices/data");

const input = {
  clientId: "22222222-2222-2222-2222-222222222222",
  number: "2026-010",
  description: "Design work",
  amount: "1200.50",
  dueDate: "",
};
const owner = ["eq", "freelancer_id", ME];

beforeEach(() => {
  calls = [];
  answer = { data: row, error: null };
  mocks.require.mockReset().mockResolvedValue(ME);
  mocks.revalidate.mockReset();
});

describe("without a session", () => {
  it.each([
    ["list", () => listInvoices()],
    ["get", () => getInvoice(ID)],
    ["create", () => createInvoiceAction(input)],
  ])("%s never reaches the database", async (_name, call) => {
    mocks.require.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(call()).rejects.toThrow("NEXT_REDIRECT");
    expect(calls).toEqual([]);
  });
});

describe("reads", () => {
  it("lists the owner's invoices, newest first, with status, client and payment link", async () => {
    answer = { data: [row], error: null };
    expect(await listInvoices()).toEqual([
      {
        id: ID,
        number: "2026-010",
        clientName: "Example Studio",
        description: "Design work",
        amountEurCents: 120_050n,
        status: "open",
        dueDate: null,
        createdAt: "2026-11-28",
        paymentPath: `/pay/${ID}`,
      },
    ]);
    expect(calls).toContainEqual(owner);
    expect(calls).toContainEqual(["order", "created_at", { ascending: false }]);
  });

  it("gets only an invoice of the owner, and does not query a bad id", async () => {
    await getInvoice(ID);
    expect(calls).toContainEqual(owner);
    calls = [];
    expect(await getInvoice("demo")).toBeNull();
    expect(calls).toEqual([]);
  });
});

describe("createInvoiceAction", () => {
  it("saves integer cents for the signed-in freelancer and never sends a status", async () => {
    const result = await createInvoiceAction({ ...input, freelancer_id: "someone-else", status: "paid" });
    expect(result).toMatchObject({ ok: true, invoice: { paymentPath: `/pay/${ID}` } });
    expect(calls.find(([method]) => method === "insert")?.[1]).toEqual({
      freelancer_id: ME,
      client_id: input.clientId,
      number: "2026-010",
      description: "Design work",
      amount_eur_cents: "120050",
      due_date: null,
    });
    expect(mocks.revalidate).toHaveBeenCalledWith("/invoices");
  });

  it("returns field errors without writing", async () => {
    expect(await createInvoiceAction({})).toMatchObject({ ok: false, code: "INVALID_INPUT" });
    expect(calls).toEqual([]);
  });

  it.each([
    ["23505", "number"],
    ["23503", "clientId"],
  ])("explains database error %s on the field %s", async (code, field) => {
    answer = { data: null, error: { code } };
    const result = await createInvoiceAction(input);
    expect(result).toMatchObject({ ok: false, code: "INVALID_INPUT" });
    expect(Object.keys("errors" in result ? result.errors : {})).toEqual([field]);
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it("logs the error code and not the message", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    answer = { data: null, error: { code: "42501", message: "Design work" } };
    expect(await createInvoiceAction(input)).toEqual({ ok: false, code: "SAVE_FAILED" });
    expect(log.mock.calls).toEqual([["invoices: create failed code=42501"]]);
    log.mockRestore();
  });
});
