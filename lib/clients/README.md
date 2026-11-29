# Clients

Server side of client management. The screens in `app/(freelancer)/clients` use it, and
`/dev/clients` previews them with sample data.
Editing and deleting have actions but no screens yet.

| Need | Use |
|---|---|
| Read in a page | `listClients()` and `getClient(id)` from `data.ts` |
| Create, edit, delete | The Server Actions in `app/(freelancer)/clients/actions.ts` |
| Field rules and error texts | `validateClient` in `schema.ts` |

## Isolation

Every read and action requires a session. Queries use the signed-in user's Supabase client, so
row level security applies, and they also filter by owner. `npm run check:rls` checks the
database side.

## Results of the actions

| Code | Meaning |
|---|---|
| `INVALID_INPUT` | `errors` has one message per wrong field |
| `NOT_FOUND` | This account has no such client |
| `HAS_INVOICES` | The client was invoiced, so it cannot be deleted |
| `SAVE_FAILED` | The database call failed; the log has the error code only |

Server Function logging is off in `next.config.ts`, because `next dev` would print the client
data passed to the actions.
