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
| ElevenLabs voice messages | Preview page, live or simulated (see below) |
| Vonage, Firecrawl | Not built |

## Voice messages (ElevenLabs)

Owner: Michella ([@Michella-stack](https://github.com/Michella-stack)). Issue #15.

**Why.** Freelancers hate chasing payments, and international clients often ignore text emails
in a foreign language. Zapy turns a reminder into a short, friendly voice message in the
client's own language, so it gets heard and paid faster. The same feature also covers corrected
invoices and payment claims: the freelancer picks what happened once, Zapy translates it, and
ElevenLabs speaks it.

**Message types**

| Type | Reasons |
|---|---|
| Payment reminder | Due soon, overdue |
| Corrected invoice | Wrong amount, wrong client details, wrong description |
| Payment claim | Not received, paid less than the invoice, paid twice (refund) |

**How it works.** The text is built on the server from the invoice details and the chosen reason
(`lib/elevenlabs/reminder.ts`), in English, Spanish, French, German, Italian or Portuguese. The
freelancer sees the client's version next to the same message in their own language. ElevenLabs
(`eleven_multilingual_v2`) turns it into audio with the chosen voice, tone and speed. Nothing is
sent until the freelancer has listened and confirmed. Sending itself is simulated until Vonage
Messages is built.

Try it at `/reminders`. Set `ELEVENLABS_API_KEY` in `.env.local` for live audio; without it the
page runs in a clearly labelled simulated mode (text only).

**Limits.** Reasons are picked from a list rather than typed, so every sentence is written in
advance in each language: translations are always correct, and nobody can make the voice say
arbitrary text with the account's credits. Free-text notes would need a translation service and
are a possible next step. The preview route has no login yet, so keep the key off public
deployments until auth exists.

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

## Notes

- Network fees apply, and converting USDC to euros has a cost.
- The tax export is a summary for an accountant. It is not a tax return or tax advice, and the
  project does not claim VeriFactu compliance.
