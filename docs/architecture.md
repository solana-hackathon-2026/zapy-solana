# Architecture

One Next.js application (web and API) with Supabase for data.

## Payment flow

1. The public page `/pay/[id]` shows a QR with `solana:<https url of /api/pay/[id]>`.
2. The wallet calls `GET` (label and icon) and then `POST` with its account.
3. The server builds an unsigned transaction: a public memo with the invoice id, two
   idempotent token account creations and two USDC transfers, with a unique reference
   key. The payer pays the network fee.
   With `ZAPY_USE_PROGRAM=1` the two transfers are replaced by one `pay_invoice` call to the
   Zapy program, which also saves a receipt.
4. The wallet signs and sends it.
5. The server finds transactions by reference and verifies success, mint, both destinations and
   both amounts.
6. Late, duplicate or unexpected payments that moved funds are kept with status `review`.

## Folders

| Path | Content |
|---|---|
| `app/(freelancer)/` | Freelancer panel |
| `app/pay/[id]/` | Public payment page |
| `app/api/` | Transaction request, verification, auth |
| `lib/money/` | Integer amounts and split |
| `lib/solana/` | Transaction building and verification |
| `lib/<integration>/` | One module per external service, with a simulated mode |
| `supabase/migrations/` | Database schema |
| `styles/tokens.css` | Design tokens (dark and light) |
| `components/ui/` | Presentational components, without business logic or data fetching |
| `components/layout/` | Panel navigation and page header |
| `lib/ui/` | Formatting and status helpers used by the components |

## UI

Run `npm run dev` and open `/dev/ui` to see every component and state. The page returns 404 in
production builds. The panel text is in English.
