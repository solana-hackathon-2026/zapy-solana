// The two steps of the phone login. Storage, Vonage and accounts are passed in.
import { type CheckResult, VerifyError } from "@/lib/vonage/live";
import type { VerificationMode } from "@/lib/vonage/verification";
import { allowedPrefixes, hashIp, hashPhone, normalizePhone } from "./identity";
import { logAuthError } from "./log";

export type ClaimedCheck =
  | { state: "ok"; phone: string; requestId: string; checksLeft: number }
  | { state: "exhausted" | "expired" };

export type AttemptStore = {
  /** Records an attempt if the send limits allow it. */
  create(input: {
    phone: string;
    phoneHash: string;
    ipHash: string;
    mode: VerificationMode;
  }): Promise<{ allowed: true; id: string } | { allowed: false; retryAfter: number }>;
  /** Another attempt for the same phone whose code is still pending. */
  findPending(
    phoneHash: string,
    mode: VerificationMode,
  ): Promise<{ id: string; requestId: string } | null>;
  markSent(id: string, requestId: string): Promise<void>;
  /** Ends an attempt and forgets its phone number. */
  close(id: string, status: "failed" | "cancelled"): Promise<void>;
  claimCheck(id: string, mode: VerificationMode): Promise<ClaimedCheck>;
  /** Marks a pending attempt as verified. False if it was no longer pending. */
  complete(id: string): Promise<boolean>;
};

export type Verifier = {
  start(phone: string): Promise<{ requestId: string }>;
  check(requestId: string, code: string): Promise<CheckResult>;
  cancel(requestId: string): Promise<boolean>;
};

export type LoginContext = {
  env: Record<string, string | undefined>;
  secret: string;
  mode: VerificationMode;
  store: AttemptStore;
  verifier: Verifier;
};

export type RequestCodeResult =
  | { ok: true; attemptId: string }
  | { ok: false; code: "INVALID_PHONE" | "COUNTRY_NOT_SUPPORTED" | "SEND_FAILED" }
  | { ok: false; code: "TOO_MANY_REQUESTS"; retryAfter?: number }
  /** An earlier code is still valid: the browser can go on with that attempt. */
  | { ok: false; code: "CODE_ALREADY_SENT"; attemptId: string };

export async function requestCode(
  { env, secret, mode, store, verifier }: LoginContext,
  input: { phone: string; ip: string },
): Promise<RequestCodeResult> {
  const phone = normalizePhone(input.phone);
  if (!phone) return { ok: false, code: "INVALID_PHONE" };
  if (!allowedPrefixes(env).some((prefix) => phone.startsWith(prefix))) {
    return { ok: false, code: "COUNTRY_NOT_SUPPORTED" };
  }

  const phoneHash = hashPhone(secret, phone);
  const pending = await store.findPending(phoneHash, mode);
  const attempt = await store.create({ phone, phoneHash, ipHash: hashIp(secret, input.ip), mode });
  if (!attempt.allowed) {
    return { ok: false, code: "TOO_MANY_REQUESTS", retryAfter: attempt.retryAfter };
  }

  // Vonage runs one verification per number, so the earlier one has to go first.
  const cancelled = pending ? await verifier.cancel(pending.requestId) : false;
  if (pending && cancelled) await store.close(pending.id, "cancelled");

  try {
    const { requestId } = await verifier.start(phone);
    await store.markSent(attempt.id, requestId);
    return { ok: true, attemptId: attempt.id };
  } catch (cause) {
    logAuthError("code not sent", cause);
    await store.close(attempt.id, "failed");
    const kind = cause instanceof VerifyError ? cause.kind : "service";
    if (kind === "conflict" && pending && !cancelled) {
      return { ok: false, code: "CODE_ALREADY_SENT", attemptId: pending.id };
    }
    if (kind === "invalid-number") return { ok: false, code: "INVALID_PHONE" };
    if (kind === "rate-limited" || kind === "conflict") {
      return { ok: false, code: "TOO_MANY_REQUESTS" };
    }
    return { ok: false, code: "SEND_FAILED" };
  }
}

export type VerifyCodeResult =
  | { ok: true; phone: string }
  | { ok: false; code: "INVALID_CODE" | "CODE_EXPIRED" | "TOO_MANY_ATTEMPTS" | "CHECK_FAILED" }
  | { ok: false; code: "WRONG_CODE"; attemptsLeft: number };

export async function verifyCode(
  { mode, store, verifier }: LoginContext,
  input: { attemptId: string; code: string },
): Promise<VerifyCodeResult> {
  const code = input.code.replace(/\s/g, "");
  // Rejected before it costs one of the three checks.
  if (!/^\d{6,10}$/.test(code)) return { ok: false, code: "INVALID_CODE" };

  const claim = await store.claimCheck(input.attemptId, mode);
  if (claim.state === "exhausted") return { ok: false, code: "TOO_MANY_ATTEMPTS" };
  if (claim.state !== "ok") return { ok: false, code: "CODE_EXPIRED" };

  let result: CheckResult;
  try {
    result = await verifier.check(claim.requestId, code);
  } catch (cause) {
    logAuthError("code not checked", cause);
    return { ok: false, code: "CHECK_FAILED" };
  }

  if (result === "ok") {
    return (await store.complete(input.attemptId))
      ? { ok: true, phone: claim.phone }
      : { ok: false, code: "CODE_EXPIRED" };
  }
  if (result === "wrong" && claim.checksLeft > 0) {
    return { ok: false, code: "WRONG_CODE", attemptsLeft: claim.checksLeft };
  }
  await store.close(input.attemptId, "failed");
  return { ok: false, code: result === "wrong" ? "TOO_MANY_ATTEMPTS" : "CODE_EXPIRED" };
}
