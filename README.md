# Zapy

International invoices for freelancers. The client pays in USDC through a Solana Pay link or QR
code, with no intermediary in the payment. One transaction splits the amount between the
freelancer's wallet and their tax wallet.

Solana **devnet** only. Hackathon prototype in progress.

## Status

| Area | State |
|---|---|
| Integer money and payment split | Implemented, unit tested |
| Transaction request, QR page, on-chain verification | Demo invoice only, not yet tested with a wallet |
| Database schema | Applied to the hosted Supabase project, [account isolation checked](supabase/README.md#account-isolation) |
| Login, clients, invoices, tax folder | Not built |
| Exchange rate | Simulated fixed rate |
| Vonage | [Credentials and simulated mode](lib/vonage/README.md), no live calls yet |
| Firecrawl, ElevenLabs | Not built |

## Run locally

Requires Node 22 or later.

```sh
npm install
cp .env.example .env.local
npm run dev
```

Set `DEMO_PAYOUT_WALLET` and `DEMO_TAX_WALLET`, then open `/pay/demo`.

### Testing with a phone

1. In Phantom: Settings, Developer Settings, Testnet Mode, and select Solana Devnet.
2. Get devnet SOL at https://faucet.solana.com and test USDC at https://faucet.circle.com
   for the paying wallet.
3. Expose the app over HTTPS and set `APP_URL` to that address.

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
