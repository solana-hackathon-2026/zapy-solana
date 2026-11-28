# Zapy

International invoices for freelancers. The client pays in USDC through a Solana Pay link or QR
code, with no intermediary in the payment. One transaction splits the amount between the
freelancer's wallet and their tax wallet.

Solana **devnet** only. Hackathon prototype in progress.

Test deployment: https://zapy-three.vercel.app/pay/demo

## Status

| Area | State |
|---|---|
| Solana program (Rust, Anchor) | [Deployed on devnet](#solana-program): splits a USDC payment between payout and tax wallets and saves a receipt |
| Integer money and payment split | Implemented, unit tested |
| Transaction request, QR page, on-chain verification | Demo invoice only. Paid on devnet with Solflare; [Phantom iOS fails](https://github.com/solana-hackathon-2026/zapy-solana/issues/36) |
| Database schema | Applied to the hosted Supabase project, [account isolation checked](supabase/README.md#account-isolation) |
| Phone login | [Built](app/api/auth/README.md), real text message received and used to sign in on a local machine; not deployed |
| Invoices | Screens with sample data, nothing is saved |
| Clients, tax folder | Not built |
| Exchange rate | Simulated fixed rate |
| ElevenLabs voice messages | Preview page, live or simulated (see below) |
| Vonage | [Verify codes, live and simulated](lib/vonage/README.md); Messages not built |
| Firecrawl | Not built |

## Solana program

Program ID (devnet): `BZBgXsi8woRijDmjVzYXGNHCWpkeMkLLh8tpwNXXaroA`
([Solana Explorer](https://explorer.solana.com/address/BZBgXsi8woRijDmjVzYXGNHCWpkeMkLLh8tpwNXXaroA?cluster=devnet))

Code: [`programs/zapy/src/lib.rs`](programs/zapy/src/lib.rs), written in Rust with Anchor during the
hackathon and deployed from Solana Playground. Owner: Michella ([@Michella-stack](https://github.com/Michella-stack)).

`pay_invoice(invoice_id, amount, tax_bps)` moves devnet USDC from the client to the freelancer's
payout wallet and tax wallet in one signature, then saves a receipt account on chain and emits an
`InvoicePaid` event.

**Security checks**

- Only devnet USDC (`4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`) is accepted.
- The payer must sign, and pays only from a token account they own.
- Money can only land in token accounts owned by the given payout and tax wallets.
- The payout and tax wallets must be different.
- The amount must be above zero, the tax share is at most 50%, and the invoice id is 1 to 32 characters.
- Integer math with overflow checks; the tax is rounded down and the rest goes to the payout wallet.
- One receipt per invoice and payout wallet (a PDA seeded with both), so the same invoice cannot be
  paid twice.
- The app never asks for private keys or seed phrases.

**How to call the program from the app** (`lib/solana/zapy-program.ts`)

- `buildProgramPaymentTransaction({ payer, payoutWallet, taxWallet, invoiceId, amountUnits, taxBps, reference, lifetime })`
  has the same shape as `buildPaymentTransaction` in `lib/solana/build.ts`, so the transaction request
  in `app/api/pay/[id]/route.ts` can switch to it. It creates the destination USDC accounts if needed,
  calls `pay_invoice`, and appends `reference` so `findReference` still finds the payment.
- `getPayInvoiceInstruction(...)` gives the bare instruction, `findReceiptAddress(payoutWallet, invoiceId)`
  the receipt account (it exists once the invoice is paid), and `splitOnChain(amount, taxBps)` the
  split the program will make.
- The app calls it only when the server variable `ZAPY_USE_PROGRAM` is `1`
  (`lib/solana/checkout.ts`). Otherwise, or for a tax share over 50%, the payment is two plain USDC
  transfers. Verification on chain is the same for both: it checks the balances that arrived.
- The receipt id is derived from the payment reference, so each payment link has its own receipt
  and cannot be paid twice. The payer also pays the receipt's rent, about 0.0015 SOL per payment on
  devnet, which is not returned.
- Known limit: anyone who knows a receipt id and the payout wallet can create that receipt by
  paying a tiny amount, which blocks that payment link. A receipt alone does not prove that the
  right amount was paid.

Build locally (optional): `anchor build` with Anchor 0.30.1, or open the file in
[Solana Playground](https://beta.solpg.io).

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

Try it at `/reminders` (new message) and `/reminders/inbox` (sent and received messages, demo
data for now). Set `ELEVENLABS_API_KEY` in `.env.local` for live audio; without it the page runs
in a clearly labelled simulated mode (text only).

**Live audio only runs locally.** The preview route requires a session. The client name, your
name and the invoice number are short free text that gets spoken, anyone with an allowed phone
number can sign in, and nothing limits how much one account spends. So a production build
(Vercel, or `npm run build` followed by `npm start`) always runs in simulated mode, even with a
key (`simulatedReason` in `lib/elevenlabs/index.ts`). Use `npm run dev` to hear real audio.

**Limits.** Reasons are picked from a list rather than typed, so every sentence is written in
advance in each language and the translations are always correct. Free-text notes would need a
translation service and are a possible next step.

## Run locally

Requires Node 22 or later.

```sh
npm install
cp .env.example .env.local
npm run dev
```

Set `DEMO_PAYOUT_WALLET` and `DEMO_TAX_WALLET`, then open `/pay/demo`.

Once money arrives for a payment link, the page hides the QR code and the server refuses to
prepare another transaction. Two payments started before either is confirmed can still both go
through, and opening `/pay/demo` again without `?ref=` starts a new demo payment.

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
