# Zapy

International invoices for freelancers. The client pays in USDC through a Solana Pay link or QR
code, with no intermediary in the payment. One transaction splits the amount between the
freelancer's wallet and their tax wallet.

Hackathon prototype, **tested on Solana devnet only. There are no real payments**: all SOL and USDC
used are test tokens with no value.

**Live demo: https://zapy-three.vercel.app** (no sign-in needed for the [demo panel](https://zapy-three.vercel.app/demo)).

**Demo video (under 3 min): https://www.youtube.com/watch?v=YfxjmIJsGmc**

| Try it | Link |
|---|---|
| Landing page | https://zapy-three.vercel.app |
| Demo payment | https://zapy-three.vercel.app/pay/demo |
| Demo panel, no sign-in | https://zapy-three.vercel.app/demo |
| Demo video | https://www.youtube.com/watch?v=YfxjmIJsGmc |

## Team

| Name | GitHub | Role |
|---|---|---|
| Michella Warren | [@Michella-stack](https://github.com/Michella-stack) | Solana program (Rust, Anchor) on devnet, ElevenLabs voice messages, tax folder and quarterly CSV export, UI and landing design |
| Viviana Andrango | [@alvi103-png](https://github.com/alvi103-png) | Project setup and CI, payment split and on-chain verification, Solana Pay checkout through the program, wallet linking, landing page, public demo panel, Vercel deployment |
| Damaris Castro | [@damcb1](https://github.com/damcb1) | Phone login with Vonage Verify, Supabase and account isolation, UI component kit, clients, invoices and settings screens, charging stored invoices |

## Status

| Area | State |
|---|---|
| Landing page and public demo panel | Live. The demo panel shows sample data, saves and sends nothing |
| Solana program (Rust, Anchor) | [Deployed on devnet](#solana-program) and used by the published demo payment |
| Demo payment: Solana Pay QR, split and on-chain verification | Paid on devnet from the published site with Solflare and with Phantom on iOS |
| Integer money and payment split | Implemented, unit tested |
| Database | Supabase, [account isolation checked](supabase/README.md#account-isolation) |
| Panel home | Signed in: invoice totals by status and recorded payments from the database. The public demo shows a demo invoice |
| Phone login (Vonage Verify) | [Live](app/api/auth/README.md): a real text message with a code signs in |
| Settings: wallets and tax share | Screen and server built; payout and tax wallets linked with Phantom by signing a message, then used to receive a devnet payment |
| Clients | List and new client, saved in the database. No screens to edit or delete yet |
| Invoices | [List, new and detail](lib/invoices/README.md) save to the database; the detail shows the payment link or the transaction. The public demo uses sample data |
| Payments for real invoices | [Quote, charge and record at `/pay/<id>`](lib/checkout/README.md). [A stored invoice has been paid on devnet](#a-stored-invoice-end-to-end) from the published site |
| Tax folder | Sample data: [Spain, US and France scenarios](#tax-folder-scenarios), CSV export for the accountant |
| ElevenLabs voice messages | Message preview in 6 languages. Live audio only runs locally ([details](#voice-messages-elevenlabs)). Sending is simulated |
| Exchange rate | [Real invoices use Coinbase's EUR/USDC rate](lib/fx/index.ts), saved with each quote. If it cannot be read, a labelled simulated rate (1.10) is used. The demo always uses the simulated rate |
| Vonage Messages and SIM Swap, Firecrawl | Not built, out of scope for now |

## Built during the hackathon

Everything in this repository was written during the Dev3pack Global Hackathon (27 to 29 November
2026); the first commit is from 28 November. Nothing was carried over from an earlier project.

The team and who built what are listed under [Team](#team).

## Solana program

Program ID (devnet): `BZBgXsi8woRijDmjVzYXGNHCWpkeMkLLh8tpwNXXaroA`
([Solana Explorer](https://explorer.solana.com/address/BZBgXsi8woRijDmjVzYXGNHCWpkeMkLLh8tpwNXXaroA?cluster=devnet))

Code: [`programs/zapy/src/lib.rs`](programs/zapy/src/lib.rs), written in Rust with Anchor during the
hackathon and deployed from Solana Playground. Owner: Michella ([@Michella-stack](https://github.com/Michella-stack)).

`pay_invoice(invoice_id, amount, tax_bps)` moves devnet USDC from the client to the freelancer's
payout wallet and tax wallet in one signature, then saves a receipt account on chain and emits an
`InvoicePaid` event.

### Proof on devnet

| What | Evidence |
|---|---|
| Program deployed | [`BZBgXsi8…XaroA`](https://explorer.solana.com/address/BZBgXsi8woRijDmjVzYXGNHCWpkeMkLLh8tpwNXXaroA?cluster=devnet), built and deployed from Solana Playground by Michella on 28 Nov 2026 |
| End-to-end payment through the program | [Transaction](https://explorer.solana.com/tx/5pGi5a8mZzeRx8u2nRwLCqLipFwmCedv89b7hgoZDi6hgzY4uFKzwAuy6U4YzLzqNsjjo7f11rPHHbhPbpJep2g8?cluster=devnet) paid by Viviana with Solflare from the published site (https://zapy-three.vercel.app/pay/demo), 28 Nov 2026 around 22:36 Madrid time |
| What happened in that one signature | 1.10 test USDC split by `pay_invoice`: 0.88 to the payout wallet, 0.22 to the tax wallet, memo `zapy:demo`, receipt account created |
| App result | The payment page marked the invoice as paid after verifying the balances on chain |
| Double payment blocked | A second attempt on the same payment link was rejected, because its receipt already exists |
| Cost | About 0.0016 test SOL in fees and receipt rent |

### A stored invoice, end to end

| What | Evidence |
|---|---|
| Payment of a stored invoice from the published site | [Transaction](https://explorer.solana.com/tx/5kU58yNdD3YFVAoX3HScqBUYEt5iPUbykNYT3jEd4D1RGp3zJbXG98x4RinnsmFA24jxDbi6df5T8m5duNCYSzP9?cluster=devnet), 29 Nov 2026 around 00:52 Madrid time |
| Invoice and rate | 5.00 EUR, quoted at 5.466273 test USDC with Coinbase's rate (1 EUR = 1.09325461 USDC) |
| What happened in that one signature | `pay_invoice` sent 4.373019 USDC to the payout wallet and 1.093254 to the tax wallet, with the memo `zapy:<invoice id>` |
| App result | The payment was stored as confirmed, the invoice became paid, and a second attempt was refused |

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

## Tax folder scenarios

The tax folder (`/taxes`, also public at `/demo/taxes`) shows how much of each payment goes to the
tax wallet. Pick a country with `?country=ES`, `US` or `FR`; the data comes from
`lib/tax/scenarios.ts`. These are simplified examples to show the idea, not tax advice. No database
or SQL is needed: the rows are sample data until paid invoices are stored.

| Country | Example freelancer | Set aside | What it covers | When it is due |
|---|---|---|---|---|
| Spain | Autónomo invoicing services | 20% | IRPF (Modelo 130 at 20% of profit, or 15%/7% withheld by Spanish clients); IVA 21% on Spanish clients (Modelo 303), reverse charge for EU businesses. Cuota de autónomos is separate | 20 Apr, 20 Jul, 20 Oct, 30 Jan |
| United States | Sole proprietor (Schedule C) | 30% | Self-employment tax 15.3% on 92.35% of net earnings, plus federal and state income tax, paid as quarterly estimates (Form 1040-ES) | 15 Apr, 15 Jun, 15 Sep, 15 Jan |
| France | Micro-entrepreneur, services | 25% | URSSAF contributions (about 21% to 26% of turnover), optional versement libératoire (1.7% to 2.2%), no VAT under the franchise threshold | Monthly or quarterly URSSAF declaration |

**Demo example.** A 1,200 EUR invoice at the fixed demo rate is 1,320 USDC. In one signature the
client pays it all: Spain sends 264 USDC to the tax wallet, the US 396 USDC and France 330 USDC,
and the rest goes to the freelancer.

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
sent until the freelancer has listened and confirmed. Sending to the client is simulated in the demo.

**Capabilities**

- Three message kinds (reminder, corrected invoice, claim) with eight reasons, picked from a list.
- Six languages: English, Spanish, French, German, Italian and Portuguese. The client hears their
  own language; the freelancer reads the same message in theirs.
- Voice, tone and speed are chosen before generating, and the audio is previewed before sending.
- A 5-step stepper at `/reminders` that folds finished steps, and a message inbox at
  `/reminders/inbox` with sent and received demo messages.
- If ElevenLabs is not available (no key, production build, or an API error), the browser's own
  voice reads the message (`lib/reminders/browser-voice.ts`), clearly labelled.
- Live audio needs a signed-in session; production always uses the simulated mode (see below).
  The public demo shows the written message only.

Try it at `/reminders` (new message) and `/reminders/inbox` (sent and received messages, demo
data for now). Set `ELEVENLABS_API_KEY` in `.env.local` for live audio; without it the page runs
in a clearly labelled simulated mode (text only).

**Live audio only runs locally.** Without a session the preview route returns the text only. The client name, your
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

1. In Solflare or Phantom, switch the network to Devnet (in Phantom, inside Testnet Mode). Use a
   wallet created only for testing.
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
`ZAPY_USE_PROGRAM=1` pays through the Solana program; remove it to use two plain USDC transfers.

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
