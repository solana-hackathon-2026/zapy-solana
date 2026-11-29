# Wallet linking

Linking the payout and tax wallets, and the tax share. The screen is `/settings`; it uses the
Phantom or Solflare provider of the browser (`injected.ts`). In development, `/dev/settings`
tries it with a real wallet and saves nothing.

## Flow

1. `requestWalletChallengeAction({ purpose, wallet })` returns a message and its id. `purpose`
   is `payout` or `tax`.
2. The wallet signs the message as UTF-8 bytes (`signMessage`). It sends no transaction.
3. `confirmWalletAction({ challengeId, signature })`, with the 64-byte signature in base64.

The actions are in `app/(freelancer)/settings/actions.ts`, with `saveTaxPercentAction(percent)`.
Pages read the current values with `getWalletSettings()` from `data.ts`.

## Rules

- A challenge works once, for five minutes, for the account and wallet it was made for. A new
  one replaces the unused one of the same purpose.
- The server verifies the signature of the stored message before saving.
- The two wallets must differ. The database function `link_wallet` checks it while saving.
- Wallets are written only with the service role, and every query filters by the session owner.
- No private key or recovery phrase is ever asked for.

| Code | Meaning |
|---|---|
| `INVALID_INPUT` | Wrong purpose, address, id or percentage |
| `SAME_WALLET` | It is already the other wallet |
| `CHALLENGE_EXPIRED` | Unknown, used or expired: ask for a new one |
| `INVALID_SIGNATURE` | The wallet did not sign that message |
| `SAVE_FAILED` | The database call failed; the log has the error code only |

## Database

Needs the migration `20261128210000_wallet_challenges.sql`, see
[supabase/README.md](../../supabase/README.md).
