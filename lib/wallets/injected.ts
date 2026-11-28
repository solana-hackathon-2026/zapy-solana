// Signing with a wallet that the browser offers (an extension, or a wallet's own browser).
// No transaction is sent and no key or recovery phrase is ever read.
import type { WalletPurpose } from "./message";

export type InjectedWallet = {
  connect(): Promise<unknown>;
  disconnect?(): Promise<unknown>;
  publicKey?: { toString(): string } | null;
  signMessage(message: Uint8Array, display?: "utf8"): Promise<Uint8Array | { signature: Uint8Array }>;
};

export const WALLET_NAMES = { phantom: "Phantom", solflare: "Solflare" } as const;
export type WalletName = keyof typeof WALLET_NAMES;

type WalletWindow = {
  phantom?: { solana?: InjectedWallet & { isPhantom?: boolean } };
  solflare?: InjectedWallet & { isSolflare?: boolean };
};

export function findWallet(scope: unknown, name: WalletName): InjectedWallet | null {
  const { phantom, solflare } = (scope ?? {}) as WalletWindow;
  if (name === "phantom") return phantom?.solana?.isPhantom ? phantom.solana : null;
  return solflare?.isSolflare ? solflare : null;
}

type Answer<T> = ({ ok: true } & T) | { ok: false; code: string };

export type LinkActions = {
  request(input: { purpose: WalletPurpose; wallet: string }): Promise<Answer<{ challengeId: string; message: string }>>;
  confirm(input: { challengeId: string; signature: string }): Promise<Answer<object>>;
};

/** True when the person closed or refused the wallet's own window. */
const isRefusal = (cause: unknown) => {
  const { code, message } = (cause ?? {}) as { code?: unknown; message?: unknown };
  return code === 4001 || (typeof message === "string" && /reject|denied|cancel|declin/i.test(message));
};

/** Connects, signs the server's message and sends the signature. Returns "LINKED" or a code. */
export async function linkWithWallet(wallet: InjectedWallet, purpose: WalletPurpose, actions: LinkActions): Promise<string> {
  try {
    // Disconnecting first makes the wallet offer the account that is selected now.
    await wallet.disconnect?.().catch(() => {});
    await wallet.connect();
    const address = wallet.publicKey?.toString();
    if (!address) return "WALLET_FAILED";

    const challenge = await actions.request({ purpose, wallet: address });
    if (!challenge.ok) return challenge.code;

    const signed = await wallet.signMessage(new TextEncoder().encode(challenge.message), "utf8");
    const bytes = signed instanceof Uint8Array ? signed : signed.signature;
    const result = await actions.confirm({
      challengeId: challenge.challengeId,
      signature: btoa(String.fromCharCode(...bytes)),
    });
    return result.ok ? "LINKED" : result.code;
  } catch (cause) {
    return isRefusal(cause) ? "REJECTED" : "WALLET_FAILED";
  }
}
