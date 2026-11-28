"use server";

// Server Actions for wallets and the tax share. Anyone can send a request to them, so each
// one checks the session and validates its input.
import { revalidatePath } from "next/cache";
import { requireFreelancer } from "@/lib/auth/session";
import { createSessionClient } from "@/lib/supabase/server";
import { parseDisplayName } from "@/lib/settings/profile";
import { getBaseUrl } from "@/lib/url";
import { walletContext } from "@/lib/wallets/data";
import { confirmLink, createChallenge, parseTaxPercent, type ChallengeResult, type LinkResult } from "@/lib/wallets/link";
import { logWalletError } from "@/lib/wallets/log";

type Failed = { ok: false; code: "SAVE_FAILED" };

/** Step 1: input `{ purpose: "payout" | "tax", wallet }`. Returns the message to sign. */
export async function requestWalletChallengeAction(input: unknown): Promise<ChallengeResult | Failed> {
  // Outside "try": without a session it redirects, which must not be caught.
  const { account, store } = await walletContext();
  try {
    const context = { site: await getBaseUrl(), account, now: new Date(), nonce: crypto.randomUUID() };
    return await createChallenge(store, context, input);
  } catch (cause) {
    logWalletError("challenge failed", cause);
    return { ok: false, code: "SAVE_FAILED" };
  }
}

/** Step 2: input `{ challengeId, signature }`, with the signature in base64. */
export async function confirmWalletAction(input: unknown): Promise<LinkResult | Failed> {
  const { store } = await walletContext();
  try {
    const result = await confirmLink(store, new Date(), input);
    if (result.ok) revalidatePath("/settings");
    return result;
  } catch (cause) {
    logWalletError("link failed", cause);
    return { ok: false, code: "SAVE_FAILED" };
  }
}

/** The share of each payment set aside for taxes, saved as the signed-in user. */
export async function saveTaxPercentAction(
  input: unknown,
): Promise<{ ok: true } | { ok: false; code: "INVALID_INPUT" } | Failed> {
  const account = await requireFreelancer();
  const percent = parseTaxPercent(input);
  if (percent === null) return { ok: false, code: "INVALID_INPUT" };
  try {
    const db = await createSessionClient();
    const { data, error } = await db.from("freelancers").update({ tax_percent: percent }).eq("id", account).select("id");
    if (error) throw error;
    if (!data?.length) return { ok: false, code: "SAVE_FAILED" };
    revalidatePath("/settings");
    return { ok: true };
  } catch (cause) {
    logWalletError("tax share failed", cause);
    return { ok: false, code: "SAVE_FAILED" };
  }
}

/** The name clients see, saved as the signed-in user. */
export async function saveDisplayNameAction(
  input: unknown,
): Promise<{ ok: true } | { ok: false; code: "INVALID_INPUT" } | Failed> {
  const account = await requireFreelancer();
  const name = parseDisplayName(input);
  if (name === null) return { ok: false, code: "INVALID_INPUT" };
  try {
    const db = await createSessionClient();
    const { data, error } = await db.from("freelancers").update({ display_name: name }).eq("id", account).select("id");
    if (error) throw error;
    if (!data?.length) return { ok: false, code: "SAVE_FAILED" };
    // The whole layout: the sidebar and the avatar show the name too.
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (cause) {
    logWalletError("name failed", cause);
    return { ok: false, code: "SAVE_FAILED" };
  }
}
