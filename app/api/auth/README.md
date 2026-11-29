# Auth routes

Phone login with Vonage Verify and Supabase sessions. Wallet linking is server only so far, see
[lib/wallets](../../../lib/wallets/README.md).

## State

| Part | State |
|---|---|
| Login, send limits, panel protection | Implemented, unit tested |
| Database part (limits and account isolation) | Checked on 2026-11-28 with `npm run check:rls`, 58 passed |
| Sign-in against Supabase | Tried on 2026-11-28 with the simulated code, on a local machine |
| Delivery of a real text message | Received on 2026-11-28 by one `+34` number, from a local machine |
| Deployed site | Not tested |

## Routes

All of them are `POST` and refuse requests from other sites.

| Route | Body | Does |
|---|---|---|
| `request-code` | `{ "phone": "+34600000000" }` | Sends a code and sets a cookie with the attempt id |
| `verify-code` | `{ "code": "123456" }` | Checks the code and creates the session |
| `sign-out` | none, posted by a form | Ends the session of this browser |

Answers are `{ "code": "..." }`. The texts shown for them are in `app/login/messages.ts`.

How a verified phone becomes a Supabase account is described in
[Login and the `freelancers` row](../../../supabase/README.md#login-and-the-freelancers-row).

## Set up

1. Apply the migrations and fill in the Supabase variables, see
   [supabase/README.md](../../../supabase/README.md).
2. Set `AUTH_SECRET` to at least 32 random characters. Everyone who uses the same Supabase
   project, including the deployed site, needs the same value. On macOS this copies a new one to
   the clipboard:

   ```sh
   openssl rand -base64 32 | tr -d '\n' | pbcopy
   ```

3. Choose how codes are sent, see [lib/vonage](../../../lib/vonage/README.md). For local work
   without spending balance, leave both Vonage credentials empty and set
   `VONAGE_SIMULATED_CODE`.

## Limits

| Limit | Value |
|---|---|
| Codes to the same number | One per 60 seconds, 3 per hour, 5 per day |
| Codes from the same IP address | 10 per hour |
| Codes in total | 30 per day |
| Checks of one code | 3 |
| Life of a code | 5 minutes |
| Countries | `+34`, or the list in `SMS_ALLOWED_PREFIXES` |

The numbers are in the `login_attempts` migration. Change them with a new migration. Live and
simulated attempts are counted apart.

Known trade-offs of a prototype:

- Someone can use up the total limit, or the limit of another person's number, and block sign-ins
  until it passes.
- The IP limit relies on `x-forwarded-for`, which Vercel writes itself. On other hosts check
  that clients cannot set it.

## Protecting data

`proxy.ts` sends visitors without a session from the panel to `/login`, and the panel layout
checks again. Pages and routes that read freelancer data must also call `requireFreelancer()`
from `lib/auth/session.ts`: a layout does not run again on every navigation. A new folder in
`app/(freelancer)` must be added to the matcher in `proxy.ts`, which a test checks. API routes
are not covered by the proxy: they check the session themselves and answer 401, as
`/api/reminders/preview` does.

## What is stored and logged

- The browser holds the attempt id and the session, both in cookies that scripts cannot read.
- `login_attempts` keeps keyed hashes of the phone and IP address. The phone itself is cleared
  when the attempt ends, or at the next code request after it expires.
- Codes are never stored. Logs hold the event and an error name or status, through
  `lib/auth/log.ts` only. These are route handlers rather than Server Functions because
  `next dev` logs the arguments of Server Functions.

## Simulated mode

It works only with `npm run dev`, outside Vercel, with no Vonage credentials and a chosen code.
Because the database may be shared with the deployed site, it can only enter accounts that it
created itself. After a real sign-in on one of them, it cannot enter it any more.
