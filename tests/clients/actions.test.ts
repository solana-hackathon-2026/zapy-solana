import { beforeEach, describe, expect, it, vi } from "vitest";

const ME = "11111111-1111-1111-1111-111111111111";
const ID = "22222222-2222-2222-2222-222222222222";
const row = {
  id: ID,
  name: "Example Studio",
  legal_name: "Example Studio GmbH",
  address: null,
  vat_id: null,
  country: "DE",
  language: "en",
  email: null,
  phone: null,
  website: null,
  created_at: "2026-11-28T10:00:00Z",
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

const session = vi.hoisted(() => ({ require: vi.fn(), revalidate: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: session.revalidate }));
vi.mock("@/lib/auth/session", () => ({ requireFreelancer: session.require }));
vi.mock("@/lib/supabase/server", () => ({
  createSessionClient: async () => ({ from: (table: string) => (calls.push(["from", table]), builder) }),
}));

const { createClientAction, updateClientAction, deleteClientAction } = await import(
  "@/app/(freelancer)/clients/actions"
);
const { getClient, listClients } = await import("@/lib/clients/data");

const input = { name: "Example Studio", legalName: "Example Studio GmbH", country: "DE" };
const owner = ["eq", "freelancer_id", ME];

beforeEach(() => {
  calls = [];
  answer = { data: row, error: null };
  session.require.mockReset().mockResolvedValue(ME);
  session.revalidate.mockReset();
});

describe("without a session", () => {
  it.each([
    ["list", () => listClients()],
    ["get", () => getClient(ID)],
    ["create", () => createClientAction(input)],
    ["update", () => updateClientAction(ID, input)],
    ["delete", () => deleteClientAction(ID)],
  ])("%s never reaches the database", async (_name, call) => {
    session.require.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(call()).rejects.toThrow("NEXT_REDIRECT");
    expect(calls).toEqual([]);
  });
});

describe("reads", () => {
  it("lists only the owner's clients, by name", async () => {
    answer = { data: [row], error: null };
    expect(await listClients()).toMatchObject([{ id: ID, legalName: "Example Studio GmbH" }]);
    expect(calls).toContainEqual(owner);
    expect(calls).toContainEqual(["order", "name"]);
  });

  it("gets one client of the owner", async () => {
    expect(await getClient(ID)).toMatchObject({ name: "Example Studio" });
    expect(calls).toContainEqual(owner);
    expect(calls).toContainEqual(["eq", "id", ID]);
  });

  it("does not query with something that is not an id", async () => {
    expect(await getClient("1 or 1=1")).toBeNull();
    expect(calls).toEqual([]);
  });
});

describe("createClientAction", () => {
  it("saves for the signed-in freelancer, ignoring any owner in the input", async () => {
    const result = await createClientAction({ ...input, freelancer_id: "someone-else" });
    expect(result).toMatchObject({ ok: true, client: { id: ID } });
    const inserted = calls.find(([method]) => method === "insert")?.[1];
    expect(inserted).toMatchObject({ freelancer_id: ME, legal_name: "Example Studio GmbH", vat_id: null });
    expect(inserted).not.toHaveProperty("legalName");
    expect(session.revalidate).toHaveBeenCalledWith("/clients");
  });

  it("returns field errors without writing", async () => {
    expect(await createClientAction({})).toMatchObject({ ok: false, code: "INVALID_INPUT" });
    expect(calls).toEqual([]);
  });

  it("logs the error code and not the message", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    answer = { data: null, error: { code: "23505", message: "billing@example.com already exists" } };
    expect(await createClientAction(input)).toEqual({ ok: false, code: "SAVE_FAILED" });
    expect(log.mock.calls).toEqual([["clients: create failed code=23505"]]);
    log.mockRestore();
  });
});

describe("updateClientAction", () => {
  it("updates only the owner's row", async () => {
    expect(await updateClientAction(ID, input)).toMatchObject({ ok: true });
    expect(calls).toContainEqual(owner);
    expect(calls.find(([method]) => method === "update")?.[1]).not.toHaveProperty("freelancer_id");
  });

  it("reports a client of someone else as not found", async () => {
    answer = { data: null, error: null };
    expect(await updateClientAction(ID, input)).toEqual({ ok: false, code: "NOT_FOUND" });
    expect(session.revalidate).not.toHaveBeenCalled();
  });
});

describe("deleteClientAction", () => {
  it("deletes only the owner's row", async () => {
    answer = { data: [{ id: ID }], error: null };
    expect(await deleteClientAction(ID)).toEqual({ ok: true });
    expect(calls).toContainEqual(owner);
  });

  it.each([
    [{ data: [], error: null }, "NOT_FOUND"],
    [{ data: null, error: { code: "23503" } }, "HAS_INVOICES"],
  ])("explains why nothing was deleted (%o)", async (response, code) => {
    answer = response;
    expect(await deleteClientAction(ID)).toEqual({ ok: false, code });
  });
});
