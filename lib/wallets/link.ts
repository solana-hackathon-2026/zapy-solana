// Linking a wallet, without Next.js or Supabase so it can be tested on its own.
import { isAddress } from "@solana/kit";
import { z } from "zod";
import { CHALLENGE_LIFETIME_MS, challengeMessage, PURPOSES, type WalletPurpose } from "./message";
import { isSignedBy } from "./signature";

export type WalletSettings = {
  payoutWallet: string | null;
  taxWallet: string | null;
  taxPercent: number;
  /** ISO date and time, set once both wallets are linked. */
  verifiedAt: string | null;
};

export type Challenge = { id: string; wallet: string; message: string; expiresAt: Date; used: boolean };

/** Every method works on one freelancer's data only. */
export type WalletStore = {
  settings(): Promise<WalletSettings>;
  /** Replaces any unused challenge for the same purpose. */
  saveChallenge(challenge: { id: string; purpose: WalletPurpose; wallet: string; message: string; expiresAt: Date }): Promise<void>;
  findChallenge(id: string): Promise<Challenge | null>;
  /** Uses the challenge and saves its wallet, in one step. */
  link(id: string): Promise<"linked" | "expired" | "same_wallet">;
};

export type ChallengeResult =
  | { ok: true; challengeId: string; message: string; expiresAt: string }
  | { ok: false; code: "INVALID_INPUT" | "SAME_WALLET" };

export type LinkResult =
  | { ok: true }
  | { ok: false; code: "INVALID_INPUT" | "CHALLENGE_EXPIRED" | "INVALID_SIGNATURE" | "SAME_WALLET" };

const challengeInput = z.object({
  purpose: z.enum(PURPOSES),
  wallet: z.string().refine((value) => isAddress(value)),
});
const linkInput = z.object({ challengeId: z.uuid(), signature: z.string().max(100) });

export async function createChallenge(
  store: WalletStore,
  context: { site: string; account: string; now: Date; nonce: string },
  input: unknown,
): Promise<ChallengeResult> {
  const parsed = challengeInput.safeParse(input);
  if (!parsed.success) return { ok: false, code: "INVALID_INPUT" };
  const { purpose, wallet } = parsed.data;

  const settings = await store.settings();
  const other = purpose === "payout" ? settings.taxWallet : settings.payoutWallet;
  if (wallet === other) return { ok: false, code: "SAME_WALLET" };

  const expiresAt = new Date(context.now.getTime() + CHALLENGE_LIFETIME_MS);
  const message = challengeMessage({ ...context, wallet, purpose, expiresAt });
  await store.saveChallenge({ id: context.nonce, purpose, wallet, message, expiresAt });
  return { ok: true, challengeId: context.nonce, message, expiresAt: expiresAt.toISOString() };
}

/** Saves the wallet only after its signature of the stored message has been verified. */
export async function confirmLink(store: WalletStore, now: Date, input: unknown): Promise<LinkResult> {
  const parsed = linkInput.safeParse(input);
  if (!parsed.success) return { ok: false, code: "INVALID_INPUT" };
  const { challengeId, signature } = parsed.data;

  const challenge = await store.findChallenge(challengeId);
  if (!challenge || challenge.used || challenge.expiresAt <= now) return { ok: false, code: "CHALLENGE_EXPIRED" };
  if (!(await isSignedBy(challenge.wallet, challenge.message, signature))) {
    return { ok: false, code: "INVALID_SIGNATURE" };
  }

  const outcome = await store.link(challengeId);
  if (outcome === "linked") return { ok: true };
  return { ok: false, code: outcome === "same_wallet" ? "SAME_WALLET" : "CHALLENGE_EXPIRED" };
}

/** A whole number from 0 to 100, or null. */
export function parseTaxPercent(input: unknown): number | null {
  const parsed = z.number().int().min(0).max(100).safeParse(input);
  return parsed.success ? parsed.data : null;
}
