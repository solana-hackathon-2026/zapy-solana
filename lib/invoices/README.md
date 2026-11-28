# Invoices

The panel's screens (list, new and detail) read and create the signed-in freelancer's invoices.
The public demo (`/demo/invoices`) shows the sample data of `sample.ts`.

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
- Each invoice has a `paymentPath`, `/pay/<id>`, where the client pays it. The detail shows
  that link and the payment's transaction ([lib/checkout](../checkout/README.md#in-the-panel)).
- The form's client selector receives only each client's id and name.
- Invoices cannot be edited or deleted from the app.

## Preview

With `npm run dev`, `/dev/invoices` shows every screen and state with sample data, without
signing in. Nothing is saved; the invoice number `fail` shows the save error. Not available in
production.
