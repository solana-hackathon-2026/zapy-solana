import { describe, expect, it, vi } from "vitest";
import { parseDisplayName } from "@/lib/settings/profile";
import { findWallet, linkWithWallet, type InjectedWallet } from "@/lib/wallets/injected";

const wallet = (changes: Partial<InjectedWallet> = {}): InjectedWallet => ({
  connect: async () => {},
  publicKey: { toString: () => "address" },
  signMessage: async () => ({ signature: new Uint8Array([1, 2, 3]) }),
  ...changes,
});
const actions = () => ({
  request: vi.fn(async () => ({ ok: true as const, challengeId: "id", message: "sign me" })),
  confirm: vi.fn(async () => ({ ok: true as const })),
});

describe("findWallet", () => {
  it("finds only the wallets the browser offers", () => {
    const solflare = { ...wallet(), isSolflare: true };
    expect(findWallet({ solflare }, "solflare")).toBe(solflare);
    expect(findWallet({ solflare }, "phantom")).toBeNull();
    expect(findWallet({}, "solflare")).toBeNull();
  });
});

describe("linkWithWallet", () => {
  it("signs the challenge and sends the signature in base64", async () => {
    const server = actions();
    expect(await linkWithWallet(wallet(), "payout", server)).toBe("LINKED");
    expect(server.request).toHaveBeenCalledWith({ purpose: "payout", wallet: "address" });
    expect(server.confirm).toHaveBeenCalledWith({ challengeId: "id", signature: "AQID" });
  });

  it("accepts a bare signature", async () => {
    const server = actions();
    await linkWithWallet(wallet({ signMessage: async () => new Uint8Array([1, 2, 3]) }), "tax", server);
    expect(server.confirm).toHaveBeenCalledWith({ challengeId: "id", signature: "AQID" });
  });

  it("does not ask for a signature when the server refuses", async () => {
    const signMessage = vi.fn();
    const server = { ...actions(), request: async () => ({ ok: false as const, code: "SAME_WALLET" }) };
    expect(await linkWithWallet(wallet({ signMessage }), "tax", server)).toBe("SAME_WALLET");
    expect(signMessage).not.toHaveBeenCalled();
  });

  it.each([
    [{ code: 4001 }, "REJECTED"],
    [new Error("User rejected the request"), "REJECTED"],
    [new Error("locked"), "WALLET_FAILED"],
  ])("reports a wallet error", async (cause, code) => {
    const failing = wallet({ signMessage: async () => Promise.reject(cause) });
    const server = actions();
    expect(await linkWithWallet(failing, "payout", server)).toBe(code);
    expect(server.confirm).not.toHaveBeenCalled();
  });
});

describe("parseDisplayName", () => {
  it("trims and limits the name", () => {
    expect(parseDisplayName("  Ana  ")).toBe("Ana");
    expect(parseDisplayName("   ")).toBeNull();
    expect(parseDisplayName("a".repeat(61))).toBeNull();
    expect(parseDisplayName(5)).toBeNull();
  });
});
