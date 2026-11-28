export const PURPOSES = ["payout", "tax"] as const;
export type WalletPurpose = (typeof PURPOSES)[number];

export const CHALLENGE_LIFETIME_MS = 5 * 60_000;

const USE: Record<WalletPurpose, string> = { payout: "receive your payments", tax: "set aside your taxes" };

/** The text the wallet shows and signs. It names everything the signature authorises. */
export function challengeMessage(input: {
  site: string;
  account: string;
  wallet: string;
  purpose: WalletPurpose;
  nonce: string;
  expiresAt: Date;
}): string {
  return [
    `Link a wallet to Zapy to ${USE[input.purpose]}.`,
    "Signing sends no transaction and costs nothing.",
    "",
    `Site: ${input.site}`,
    `Account: ${input.account}`,
    `Wallet: ${input.wallet}`,
    `Use: ${input.purpose}`,
    `Nonce: ${input.nonce}`,
    `Expires: ${input.expiresAt.toISOString()}`,
  ].join("\n");
}
