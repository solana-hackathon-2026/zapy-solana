import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type AttemptStore,
  type LoginContext,
  type Verifier,
  requestCode,
  verifyCode,
} from "@/lib/auth/login";
import { VerifyError } from "@/lib/vonage/live";

const PHONE = "+34600123456";
const CODE = "135790";
const input = { phone: "+34 600 123 456", ip: "203.0.113.7" };

let logged: string[];

function setup(
  store: Partial<AttemptStore> = {},
  verifier: Partial<Verifier> = {},
  env: Record<string, string> = {},
) {
  const context = {
    env,
    secret: "s".repeat(32),
    mode: "live",
    store: {
      create: vi.fn().mockResolvedValue({ allowed: true, id: "new" }),
      findPending: vi.fn().mockResolvedValue(null),
      markSent: vi.fn(),
      close: vi.fn(),
      claimCheck: vi
        .fn()
        .mockResolvedValue({ state: "ok", phone: PHONE, requestId: "req", checksLeft: 2 }),
      complete: vi.fn().mockResolvedValue(true),
      ...store,
    },
    verifier: {
      start: vi.fn().mockResolvedValue({ requestId: "req" }),
      check: vi.fn().mockResolvedValue("ok"),
      cancel: vi.fn().mockResolvedValue(true),
      ...verifier,
    },
  } satisfies LoginContext;
  return context;
}

beforeEach(() => {
  logged = [];
  for (const method of ["log", "info", "warn", "error", "debug"] as const) {
    vi.spyOn(console, method).mockImplementation((...args) => {
      logged.push(args.map(String).join(" "));
    });
  }
});

afterEach(() => {
  // Whatever happened, neither the phone nor the code reached the log.
  expect(logged.join("\n")).not.toMatch(/600\D?123\D?456|135790/);
  vi.restoreAllMocks();
});

describe("requestCode", () => {
  it("sends a code and keeps the link on the server", async () => {
    const context = setup();
    expect(await requestCode(context, input)).toEqual({ ok: true, attemptId: "new" });
    expect(context.verifier.start).toHaveBeenCalledWith(PHONE);
    expect(context.store.markSent).toHaveBeenCalledWith("new", "req");

    const created = vi.mocked(context.store.create).mock.calls[0][0];
    expect(created.phoneHash).toMatch(/^[0-9a-f]{64}$/);
    expect(created.ipHash).toMatch(/^[0-9a-f]{64}$/);
    expect(created.ipHash).not.toContain("203.0.113.7");
  });

  it("rejects a number it cannot read", async () => {
    const context = setup();
    expect(await requestCode(context, { ...input, phone: "600123456" })).toEqual({
      ok: false,
      code: "INVALID_PHONE",
    });
    expect(context.store.create).not.toHaveBeenCalled();
  });

  it("sends only to allowed countries", async () => {
    const french = { ...input, phone: "+33612345678" };
    const blocked = setup();
    expect(await requestCode(blocked, french)).toMatchObject({ code: "COUNTRY_NOT_SUPPORTED" });
    expect(blocked.verifier.start).not.toHaveBeenCalled();

    const allowed = setup({}, {}, { SMS_ALLOWED_PREFIXES: "+34,+33" });
    expect(await requestCode(allowed, french)).toMatchObject({ ok: true });
  });

  it("sends nothing once a limit is reached", async () => {
    const context = setup({
      create: vi.fn().mockResolvedValue({ allowed: false, retryAfter: 42 }),
      findPending: vi.fn().mockResolvedValue({ id: "old", requestId: "old-req" }),
    });
    expect(await requestCode(context, input)).toEqual({
      ok: false,
      code: "TOO_MANY_REQUESTS",
      retryAfter: 42,
    });
    expect(context.verifier.start).not.toHaveBeenCalled();
    expect(context.verifier.cancel).not.toHaveBeenCalled();
  });

  it("cancels the earlier code before sending a new one", async () => {
    const context = setup({
      findPending: vi.fn().mockResolvedValue({ id: "old", requestId: "old-req" }),
    });
    expect(await requestCode(context, input)).toMatchObject({ ok: true });
    expect(context.verifier.cancel).toHaveBeenCalledWith("old-req");
    expect(context.store.close).toHaveBeenCalledWith("old", "cancelled");
  });

  it("goes back to the earlier code when it cannot be replaced", async () => {
    const context = setup(
      { findPending: vi.fn().mockResolvedValue({ id: "old", requestId: "old-req" }) },
      {
        cancel: vi.fn().mockResolvedValue(false),
        start: vi.fn().mockRejectedValue(new VerifyError("conflict", 409)),
      },
    );
    expect(await requestCode(context, input)).toEqual({
      ok: false,
      code: "CODE_ALREADY_SENT",
      attemptId: "old",
    });
    expect(context.store.close).toHaveBeenCalledWith("new", "failed");
    expect(context.store.close).not.toHaveBeenCalledWith("old", "cancelled");
  });

  it.each([
    ["no-balance", "SEND_FAILED"],
    ["service", "SEND_FAILED"],
    ["invalid-number", "INVALID_PHONE"],
    ["rate-limited", "TOO_MANY_REQUESTS"],
    ["conflict", "TOO_MANY_REQUESTS"],
  ] as const)("answers %s with %s", async (kind, code) => {
    const context = setup({}, { start: vi.fn().mockRejectedValue(new VerifyError(kind)) });
    expect(await requestCode(context, input)).toEqual({ ok: false, code });
    expect(context.store.close).toHaveBeenCalledWith("new", "failed");
    expect(logged).toHaveLength(1);
  });

  it("does not log what an unexpected error says", async () => {
    const leak = Object.assign(new Error(`rejected ${PHONE}`), { code: PHONE });
    const context = setup({}, { start: vi.fn().mockRejectedValue(leak) });
    expect(await requestCode(context, input)).toMatchObject({ code: "SEND_FAILED" });
  });
});

describe("verifyCode", () => {
  const attempt = { attemptId: "new", code: CODE };

  it("returns the phone kept on the server", async () => {
    const context = setup();
    expect(await verifyCode(context, attempt)).toEqual({ ok: true, phone: PHONE });
    expect(context.verifier.check).toHaveBeenCalledWith("req", CODE);
  });

  it("does not spend a check on something that is not a code", async () => {
    const context = setup();
    expect(await verifyCode(context, { ...attempt, code: "12ab" })).toMatchObject({
      code: "INVALID_CODE",
    });
    expect(context.store.claimCheck).not.toHaveBeenCalled();
  });

  it.each(["expired", "exhausted"] as const)("does not ask Vonage when %s", async (state) => {
    const context = setup({ claimCheck: vi.fn().mockResolvedValue({ state }) });
    const expected = state === "expired" ? "CODE_EXPIRED" : "TOO_MANY_ATTEMPTS";
    expect(await verifyCode(context, attempt)).toEqual({ ok: false, code: expected });
    expect(context.verifier.check).not.toHaveBeenCalled();
  });

  it("says how many attempts are left", async () => {
    const context = setup({}, { check: vi.fn().mockResolvedValue("wrong") });
    expect(await verifyCode(context, attempt)).toEqual({
      ok: false,
      code: "WRONG_CODE",
      attemptsLeft: 2,
    });
    expect(context.store.close).not.toHaveBeenCalled();
  });

  it("ends the attempt on the last wrong code", async () => {
    const context = setup(
      {
        claimCheck: vi
          .fn()
          .mockResolvedValue({ state: "ok", phone: PHONE, requestId: "req", checksLeft: 0 }),
      },
      { check: vi.fn().mockResolvedValue("wrong") },
    );
    expect(await verifyCode(context, attempt)).toMatchObject({ code: "TOO_MANY_ATTEMPTS" });
    expect(context.store.close).toHaveBeenCalledWith("new", "failed");
  });

  it("ends an attempt that Vonage calls expired", async () => {
    const context = setup({}, { check: vi.fn().mockResolvedValue("expired") });
    expect(await verifyCode(context, attempt)).toMatchObject({ code: "CODE_EXPIRED" });
    expect(context.store.close).toHaveBeenCalledWith("new", "failed");
  });

  it("signs nobody in when the check fails", async () => {
    const context = setup({}, { check: vi.fn().mockRejectedValue(new VerifyError("service")) });
    expect(await verifyCode(context, attempt)).toEqual({ ok: false, code: "CHECK_FAILED" });
    expect(context.store.complete).not.toHaveBeenCalled();
  });

  it("uses a correct code only once", async () => {
    const context = setup({ complete: vi.fn().mockResolvedValue(false) });
    expect(await verifyCode(context, attempt)).toEqual({ ok: false, code: "CODE_EXPIRED" });
  });
});
