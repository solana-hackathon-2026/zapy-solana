"use client";

import { useState, useSyncExternalStore } from "react";
import { Alert, Badge, Button, GlassCard } from "@/components/ui";
import { findWallet, linkWithWallet, WALLET_NAMES, type LinkActions, type WalletName } from "@/lib/wallets/injected";
import type { WalletPurpose } from "@/lib/wallets/message";

const TEXT: Record<WalletPurpose, { title: string; description: string }> = {
  payout: { title: "Payout wallet", description: "Where your share of each payment arrives." },
  tax: { title: "Tax wallet", description: "Where the share you set aside for taxes arrives." },
};

const ERRORS: Record<string, string> = {
  SAME_WALLET: "That is your other wallet. Switch to a different account in your wallet and try again.",
  CHALLENGE_EXPIRED: "The request expired. Try again.",
  INVALID_SIGNATURE: "The signature does not match the connected account. Try again.",
  INVALID_INPUT: "The wallet sent an address or signature that cannot be used.",
  REJECTED: "You cancelled the request in your wallet. Nothing changed.",
  WALLET_FAILED: "The wallet did not answer. Unlock it and try again.",
  SAVE_FAILED: "The wallet could not be saved. Try again in a moment.",
};

const NAMES = Object.keys(WALLET_NAMES) as WalletName[];
const noChanges = () => () => {};
const detected = () => NAMES.filter((name) => findWallet(window, name)).join(",");

type Props = { purpose: WalletPurpose; wallet: string | null; actions: LinkActions };

export function WalletCard({ purpose, wallet, actions }: Props) {
  // Null while rendering on the server, which cannot know which wallets the browser has.
  const found = useSyncExternalStore(noChanges, detected, () => null);
  const [busy, setBusy] = useState<WalletName | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const { title, description } = TEXT[purpose];
  const available = NAMES.filter((name) => found?.split(",").includes(name));

  async function link(name: WalletName) {
    const provider = findWallet(window, name);
    if (!provider) return setResult("WALLET_FAILED");
    setBusy(name);
    setResult(null);
    setResult(await linkWithWallet(provider, purpose, actions));
    setBusy(null);
  }

  return (
    <GlassCard as="section" tone={purpose === "tax" ? "tax" : undefined} aria-label={title} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">{title}</h2>
        <Badge tone={wallet ? "success" : "warning"}>{wallet ? "Linked" : "Not linked"}</Badge>
      </div>
      <p className="text-sm text-fg-muted">{description}</p>
      {wallet && <p className="font-mono text-sm break-all">{wallet}</p>}

      {found === "" ? (
        <p className="text-sm">
          No wallet found in this browser. Install the Phantom or Solflare extension, or on a phone open
          this page in the wallet&apos;s own browser.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {available.map((name) => (
            <Button
              key={name}
              variant={wallet ? "secondary" : "primary"}
              loading={busy === name}
              disabled={busy !== null}
              onClick={() => link(name)}
            >
              {wallet ? "Change with" : "Link with"} {WALLET_NAMES[name]}
            </Button>
          ))}
        </div>
      )}
      <p className="text-xs text-fg-muted">
        You sign a message: no money moves, and Zapy never asks for your recovery phrase.
      </p>
      {busy && <p role="status" className="text-sm">Check your wallet to approve the request.</p>}
      {result === "LINKED" && <Alert tone="success">{title} linked.</Alert>}
      {result && result !== "LINKED" && <Alert tone="error">{ERRORS[result] ?? ERRORS.SAVE_FAILED}</Alert>}
    </GlassCard>
  );
}
