import { generateKeyPairSigner, getBase64Decoder, signBytes, type KeyPairSigner } from "@solana/kit";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { confirmLink, createChallenge, parseTaxPercent, type Challenge, type WalletStore } from "@/lib/wallets/link";
import { isSignedBy } from "@/lib/wallets/signature";

const now = new Date("2026-11-28T10:00:00Z");
const later = (minutes: number) => new Date(now.getTime() + minutes * 60_000);

let payout: KeyPairSigner;
let tax: KeyPairSigner;
beforeAll(async () => {
  [payout, tax] = await Promise.all([generateKeyPairSigner(), generateKeyPairSigner()]);
});

const sign = async (signer: KeyPairSigner, message: string) =>
  getBase64Decoder().decode(await signBytes(signer.keyPair.privateKey, new TextEncoder().encode(message)));

/** In memory, with the same single use and "different wallets" rules as `link_wallet`. */
function memoryStore() {
  const wallets: Record<"payout" | "tax", string | null> = { payout: null, tax: null };
  const challenges = new Map<string, Challenge & { purpose: "payout" | "tax" }>();
  const store: WalletStore = {
    settings: async () => ({ payoutWallet: wallets.payout, taxWallet: wallets.tax, taxPercent: 20, verifiedAt: null }),
    saveChallenge: async (challenge) => {
      for (const [id, old] of challenges) if (old.purpose === challenge.purpose && !old.used) challenges.delete(id);
      challenges.set(challenge.id, { ...challenge, used: false });
    },
    findChallenge: async (id) => challenges.get(id) ?? null,
    link: async (id) => {
      const challenge = challenges.get(id);
      if (!challenge || challenge.used) return "expired";
      challenge.used = true;
      if (wallets[challenge.purpose === "payout" ? "tax" : "payout"] === challenge.wallet) return "same_wallet";
      wallets[challenge.purpose] = challenge.wallet;
      return "linked";
    },
  };
  return { store, wallets };
}

let memory: ReturnType<typeof memoryStore>;
let counter = 0;
beforeEach(() => {
  memory = memoryStore();
});

async function challenge(purpose: "payout" | "tax", wallet: string, account = "account-1") {
  const nonce = `00000000-0000-4000-8000-${String(++counter).padStart(12, "0")}`;
  const result = await createChallenge(memory.store, { site: "https://zapy.test", account, now, nonce }, { purpose, wallet });
  if (!result.ok) throw new Error(result.code);
  return result;
}

describe("createChallenge", () => {
  it("names the site, account, wallet, use, nonce and expiry in the message", async () => {
    const { message, challengeId, expiresAt } = await challenge("payout", payout.address);
    for (const part of ["https://zapy.test", "account-1", payout.address, "Use: payout", challengeId, expiresAt]) {
      expect(message).toContain(part);
    }
    expect(expiresAt).toBe(later(5).toISOString());
  });

  it.each([null, {}, { purpose: "other", wallet: "x" }, { purpose: "payout", wallet: "not-an-address" }])(
    "rejects %o",
    async (input) => {
      const context = { site: "s", account: "a", now, nonce: "n" };
      expect(await createChallenge(memory.store, context, input)).toEqual({ ok: false, code: "INVALID_INPUT" });
    },
  );

  it("refuses the other wallet", async () => {
    memory.wallets.tax = payout.address;
    const context = { site: "s", account: "a", now, nonce: "n" };
    const result = await createChallenge(memory.store, context, { purpose: "payout", wallet: payout.address });
    expect(result).toEqual({ ok: false, code: "SAME_WALLET" });
  });
});

describe("confirmLink", () => {
  it("links both wallets with their signatures", async () => {
    for (const [purpose, signer] of [["payout", payout], ["tax", tax]] as const) {
      const { challengeId, message } = await challenge(purpose, signer.address);
      const input = { challengeId, signature: await sign(signer, message) };
      expect(await confirmLink(memory.store, later(1), input)).toEqual({ ok: true });
    }
    expect(memory.wallets).toEqual({ payout: payout.address, tax: tax.address });
  });

  it("works only once", async () => {
    const { challengeId, message } = await challenge("payout", payout.address);
    const input = { challengeId, signature: await sign(payout, message) };
    await confirmLink(memory.store, now, input);
    expect(await confirmLink(memory.store, now, input)).toEqual({ ok: false, code: "CHALLENGE_EXPIRED" });
  });

  it("expires after five minutes", async () => {
    const { challengeId, message } = await challenge("payout", payout.address);
    const input = { challengeId, signature: await sign(payout, message) };
    expect(await confirmLink(memory.store, later(5), input)).toEqual({ ok: false, code: "CHALLENGE_EXPIRED" });
    expect(memory.wallets.payout).toBeNull();
  });

  it("is replaced by a newer challenge", async () => {
    const old = await challenge("payout", payout.address);
    await challenge("payout", payout.address);
    const input = { challengeId: old.challengeId, signature: await sign(payout, old.message) };
    expect(await confirmLink(memory.store, now, input)).toEqual({ ok: false, code: "CHALLENGE_EXPIRED" });
  });

  it("rejects the signature of another wallet or of another message, saving nothing", async () => {
    const { challengeId, message } = await challenge("payout", payout.address);
    for (const signature of [await sign(tax, message), await sign(payout, `${message} `), "AAAA", ""]) {
      expect(await confirmLink(memory.store, now, { challengeId, signature })).toEqual({
        ok: false,
        code: "INVALID_SIGNATURE",
      });
    }
    expect(memory.wallets.payout).toBeNull();
  });

  it("refuses a wallet that became the other one meanwhile", async () => {
    const { challengeId, message } = await challenge("tax", payout.address);
    memory.wallets.payout = payout.address;
    const input = { challengeId, signature: await sign(payout, message) };
    expect(await confirmLink(memory.store, now, input)).toEqual({ ok: false, code: "SAME_WALLET" });
    expect(memory.wallets.tax).toBeNull();
  });

  it("rejects input that is not an id", async () => {
    expect(await confirmLink(memory.store, now, { challengeId: "1", signature: "x" })).toEqual({
      ok: false,
      code: "INVALID_INPUT",
    });
  });
});

describe("isSignedBy", () => {
  it("is false for a malformed address or signature", async () => {
    expect(await isSignedBy("nope", "hello", await sign(payout, "hello"))).toBe(false);
    expect(await isSignedBy(payout.address, "hello", "%%%")).toBe(false);
    expect(await isSignedBy(payout.address, "hello", await sign(payout, "hello"))).toBe(true);
  });
});

describe("parseTaxPercent", () => {
  it("accepts whole numbers from 0 to 100", () => {
    expect([0, 20, 100].map(parseTaxPercent)).toEqual([0, 20, 100]);
    expect([-1, 101, 20.5, "20", null, NaN].map(parseTaxPercent)).toEqual([null, null, null, null, null, null]);
  });
});
