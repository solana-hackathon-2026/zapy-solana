import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { SimulatedSignInRefused, signIn } from "@/lib/auth/account";
import { accountEmail } from "@/lib/auth/identity";

const secret = "s".repeat(32);
const phone = "+34600123456";

type Setup = {
  /** Id of the freelancer that already owns the phone. */
  owner?: string;
  signInMode?: string;
  createError?: { code: string };
};

function setup({ owner, signInMode, createError }: Setup = {}) {
  const user = { id: "user-1", email: "old@phone.zapy.invalid", app_metadata: {} };
  if (signInMode) user.app_metadata = { sign_in: signInMode };
  const upsert = vi.fn().mockResolvedValue({ error: null });
  const auth = {
    getUserById: vi.fn().mockResolvedValue({ data: { user }, error: null }),
    createUser: vi.fn().mockResolvedValue({ data: {}, error: createError ?? null }),
    generateLink: vi.fn().mockResolvedValue({
      data: { user, properties: { hashed_token: "hash" } },
      error: null,
    }),
    updateUserById: vi.fn().mockResolvedValue({ data: {}, error: null }),
  };
  const lookup = vi.fn().mockResolvedValue({ data: owner ? { id: owner } : null, error: null });
  const admin = {
    auth: { admin: auth },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: lookup }) }), upsert }),
  } as unknown as SupabaseClient;
  const verifyOtp = vi.fn().mockResolvedValue({ data: {}, error: null });
  const session = { auth: { verifyOtp } } as unknown as SupabaseClient;
  return { clients: { admin, session }, auth, upsert, verifyOtp };
}

describe("signIn", () => {
  it("creates the account, the freelancer row and the session", async () => {
    const test = setup({ signInMode: "live" });
    await signIn(test.clients, { secret, phone, mode: "live" });

    expect(test.auth.createUser).toHaveBeenCalledWith({
      email: accountEmail(secret, phone),
      email_confirm: true,
      app_metadata: { sign_in: "live" },
    });
    expect(test.upsert).toHaveBeenCalledWith(
      { id: "user-1", phone },
      { onConflict: "id", ignoreDuplicates: true },
    );
    expect(test.verifyOtp).toHaveBeenCalledWith({ token_hash: "hash", type: "email" });
  });

  it("reuses the account that owns the phone", async () => {
    const test = setup({ owner: "user-1" });
    await signIn(test.clients, { secret, phone, mode: "live" });
    expect(test.auth.createUser).not.toHaveBeenCalled();
    expect(test.auth.generateLink).toHaveBeenCalledWith({
      type: "magiclink",
      email: "old@phone.zapy.invalid",
    });
  });

  it("recovers a sign-up that stopped halfway", async () => {
    const test = setup({ createError: { code: "email_exists" } });
    await signIn(test.clients, { secret, phone, mode: "live" });
    expect(test.verifyOtp).toHaveBeenCalled();
  });

  it("stops on any other error", async () => {
    const test = setup({ createError: { code: "unexpected_failure" } });
    await expect(signIn(test.clients, { secret, phone, mode: "live" })).rejects.toMatchObject({
      code: "unexpected_failure",
    });
    expect(test.verifyOtp).not.toHaveBeenCalled();
  });

  it.each([
    ["an account made by a real sign-in", { owner: "user-1", signInMode: "live" }],
    ["an account without a mark", { owner: "user-1" }],
    ["an unfinished real sign-up", { createError: { code: "email_exists" } }],
  ])("keeps the simulated mode out of %s", async (_name, options) => {
    const test = setup(options);
    await expect(signIn(test.clients, { secret, phone, mode: "simulated" })).rejects.toThrow(
      SimulatedSignInRefused,
    );
    expect(test.upsert).not.toHaveBeenCalled();
    expect(test.verifyOtp).not.toHaveBeenCalled();
  });

  it("lets the simulated mode into its own accounts", async () => {
    const test = setup({ owner: "user-1", signInMode: "simulated" });
    await signIn(test.clients, { secret, phone, mode: "simulated" });
    expect(test.verifyOtp).toHaveBeenCalled();
    expect(test.auth.updateUserById).not.toHaveBeenCalled();
  });

  it("closes the simulated mode out after a real sign-in", async () => {
    const test = setup({ owner: "user-1", signInMode: "simulated" });
    await signIn(test.clients, { secret, phone, mode: "live" });
    expect(test.auth.updateUserById).toHaveBeenCalledWith("user-1", {
      app_metadata: { sign_in: "live" },
    });
  });
});
