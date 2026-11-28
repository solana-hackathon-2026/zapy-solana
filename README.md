# Zapy

International invoices for freelancers. The client pays in USDC through a Solana Pay link or QR
code, with no intermediary in the payment. One transaction splits the amount between the
freelancer's wallet and their tax wallet.

Solana **devnet** only. Hackathon prototype in progress.

Test deployment: https://zapy-three.vercel.app/pay/demo

## Status

| Area | State |
|---|---|
| Integer money and payment split | Implemented, unit tested |
| Transaction request, QR page, on-chain verification | Demo invoice only. Paid on devnet with Solflare; [Phantom iOS fails](https://github.com/solana-hackathon-2026/zapy-solana/issues/36) |
| Database schema | Applied to the hosted Supabase project, [account isolation checked](supabase/README.md#account-isolation) |
| Phone login | [Built](app/api/auth/README.md), tried locally with the simulated code; no real text message yet |
| Clients, invoices, tax folder | Not built |
| Exchange rate | Simulated fixed rate |
| Vonage | [Verify codes, live and simulated](lib/vonage/README.md); delivery untested |
| Firecrawl, ElevenLabs | Not built |

## Run locally

Requires Node 22 or later.

```sh
npm install
cp .env.example .env.local
npm run dev
```

Set `DEMO_PAYOUT_WALLET` and `DEMO_TAX_WALLET`, then open `/pay/demo`.

The panel (`/dashboard` and the other sections) requires a sign-in at `/login`. It needs the
Supabase variables, `AUTH_SECRET` and a way to send codes, see
[app/api/auth/README.md](app/api/auth/README.md).

### Testing with a phone

1. In Solflare, switch the network to Devnet. Use a wallet created only for testing.
2. Get devnet SOL at https://faucet.solana.com and test USDC at https://faucet.circle.com
   for the paying wallet. It must differ from the payout and tax wallets.
3. Open the test deployment on a computer. To test local changes instead, expose the app over
   HTTPS and set `APP_URL` to that address.
4. Scan the QR with the scanner of the wallet, not from its Send screen.

## Deploy

The app runs on Vercel. It is not connected to GitHub, so merging does not deploy: someone with
access to the Vercel project deploys by hand, from an up to date `dev`.

```sh
git switch dev && git pull
npx vercel@latest login
npx vercel@latest link --project zapy   # first time only
npx vercel@latest deploy --prod
```

The production environment needs `APP_URL`, `DEMO_PAYOUT_WALLET` and `DEMO_TAX_WALLET`.

Sign-in also needs the three Supabase variables, `AUTH_SECRET` and the two Vonage credentials.
Without them the panel stays closed. With the Vonage credentials, any visitor can cause text
messages to be sent, within the [send limits](app/api/auth/README.md#limits).

## Checks

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

`npm run check:rls` checks account isolation against the Supabase project in `.env.local`, see
[supabase/README.md](supabase/README.md).

`npm run check:vonage` checks the Vonage credentials in `.env.local` without sending a message, see
[lib/vonage/README.md](lib/vonage/README.md).

## Notes

- Network fees apply, and converting USDC to euros has a cost.
- The tax export is a summary for an accountant. It is not a tax return or tax advice, and the
  project does not claim VeriFactu compliance.
