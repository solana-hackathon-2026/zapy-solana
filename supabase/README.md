# Supabase

Database and user accounts for Zapy. The schema lives in `migrations/`.

## Set up

The team shares one hosted project. Ask for an invitation to its organization.

1. In the dashboard, under **Authentication → Sign In / Providers**, turn off
   **Allow new users to sign up** and keep the **Email** provider enabled.
2. Fill in `.env.local` (copy it from `.env.example`):

   | Variable | Value in the dashboard | Where it may be used |
   |---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL | Browser and server |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable key (`sb_publishable_…`) | Browser and server |
   | `SUPABASE_SERVICE_ROLE_KEY` | Secret key (`sb_secret_…`) | Server only, bypasses RLS |

3. Link the CLI to the project and apply the migrations. `<project-ref>` is the id in the
   dashboard URL, and `link` asks for the database password.

   ```sh
   supabase login
   supabase link --project-ref <project-ref>
   supabase db push --dry-run
   supabase db push
   ```

## Changing the schema

Add a new file with `supabase migration new <name>`, then push it. Never edit a migration that
is already applied, and do not change tables from the dashboard: the migration history would no
longer match.

## Account isolation

```sh
npm run check:rls
```

It reads `.env.local`, creates two temporary accounts in that project, checks what each one can
read and write, and deletes them. Run it after every migration. It also fails if public sign-up
is enabled.

| Table | Signed-in owner | Server (service role) |
|---|---|---|
| `freelancers` | Read; update `display_name` and `tax_percent` | Everything |
| `clients` | Read, create, update, delete | Everything |
| `invoices` | Read, create (always as `open`) | Everything |
| `payment_requests` | Read | Everything |
| `payments` | Read | Everything |
| `login_attempts` | Nothing | Everything |
| `wallet_challenges` | Nothing | Everything |

The two functions of the login (`create_login_attempt`, `claim_login_check`) run for the service
role only. So does `link_wallet`, which saves a wallet after its signature was verified.

Other accounts and visitors without a session get nothing. The public payment page therefore
reads through the server, and every service role query must filter by owner.

## Login and the `freelancers` row

Design of the SMS login, implemented in `lib/auth/`. The routes, limits and what is stored are
described in [app/api/auth/README.md](../app/api/auth/README.md).

1. Vonage Verify sends the code and checks it.
2. When the code is correct, the server looks the account up by phone number. If there is none,
   it creates the user with the admin API, using an internal address under
   `phone.zapy.invalid` that never receives mail. The address is derived from the phone number
   with a server secret, so a half-finished sign-up can be recovered instead of duplicated.
3. The server inserts the `freelancers` row with the same `id` as the user and the phone in
   E.164 format (`+34…`), ignoring the insert if the row exists. This runs on every login.
4. The server generates a one-time sign-in link (`auth.admin.generateLink`), sends it nowhere,
   and redeems it itself (`auth.verifyOtp`) on a client that stores the session in cookies.

Only the server creates accounts, which is why public sign-up is disabled.

Each user is marked with `app_metadata.sign_in` (`live` or `simulated`). The simulated mode only
enters accounts marked `simulated`.

[Supabase limits token verifications per IP address](https://supabase.com/docs/guides/auth/rate-limits),
30 every 5 minutes by default, and here they all come from the server. Check the value under
**Authentication → Rate Limits**. The app does not forward the visitor's address to Supabase.
