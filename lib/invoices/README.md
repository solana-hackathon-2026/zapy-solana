# Invoices

Server side of invoicing. The screens still show the sample data of `sample.ts`.

| Need | Use |
|---|---|
| Read in a page | `listInvoices()` and `getInvoice(id)` from `data.ts` |
| Create | `createInvoiceAction(values)` in `app/(freelancer)/invoices/actions.ts` |
| The client list for the form | `listClients()` from `lib/clients/data.ts` |

- `values` has the form's fields: `clientId`, `number`, `description`, `amount` (text in euros)
  and `dueDate`. Amounts are stored as integer cents.
- Invalid values, a repeated number or a client of another account answer `INVALID_INPUT` with
  one message per field. `SAVE_FAILED` means the database call failed.
- Every call requires a session, uses the user's Supabase client, so row level security
  applies, and filters by owner. New invoices are always `open`.
- Each invoice has a `paymentPath`, `/pay/<id>`. **That page does not charge it yet**: it
  arrives with stored payment requests (#9).

## Connecting the screens

Replace the imports of `sample.ts` with `data.ts`, save from the form with the action, use
`paymentPath` for the link and remove the sample notices. The public demo must keep using
`sample.ts`.
