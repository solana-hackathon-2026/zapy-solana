# Checkout

How a stored invoice is paid at `/pay/<invoice id>`. The demo (`/pay/demo`) uses
`lib/payments.ts` and stores nothing.

1. **Quote.** Opening the page saves a row in `payment_requests`: a new reference, the rate,
   the amounts and the freelancer's wallets. It lasts 15 minutes and is reused while it has
   more than 90 seconds left and the amount, wallets and tax share are unchanged.
2. **Before charging.** `/api/pay/<id>` reads the chain for every quote of the invoice. It
   refuses an invoice that is paid, in review or cancelled, and an expired quote.
3. **Recording.** Each transaction that moved money to the freelancer is saved once in
   `payments`. The first good one is `confirmed` and the invoice becomes `paid`. A wrong
   amount, a late or second payment, or money for a cancelled invoice is kept in `review`.

The page is public, so these reads and writes use the service role: knowing the invoice id is
what grants access. It shows the invoice number, the freelancer's name, the description and the
amounts, and nothing about the client. The memo on chain is the invoice id.

## Limits

- A payment is recorded when someone has the payment page open or opens it later. Nothing
  watches the chain in the background.
- Two payers who ask before either transaction is confirmed can both pay. The second payment is
  kept in review.
- The Zapy program's receipt is per quote; the one-payment-per-invoice rule is the server's.
- The exchange rate is fixed and simulated (#12).
- The panel does not show the payment link yet.
