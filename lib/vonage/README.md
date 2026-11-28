# Vonage

Phone verification and messages. `index.ts` is the single entry point and runs on the server only.

## State

| Part | State |
|---|---|
| Credentials, token signing, mode detection | Implemented, unit tested |
| Phone verification | Live and simulated, unit tested with a stubbed network. No real message sent |
| Messages, SIM Swap | Not built |

## Verify

Live mode uses [Verify v2](https://developer.vonage.com/en/api/verify.v2): one SMS step, a 6 digit
code, 300 seconds, brand `Zapy`. No sender ID is set, so Vonage uses the brand. `live.ts` never
passes response bodies on, because they can repeat the phone number.

## Modes

| Environment | Result |
|---|---|
| Both credentials set and readable | Live |
| No credentials, `npm run dev`, `VONAGE_SIMULATED_CODE` set | Simulated, accepts that code only |
| No credentials, no code | Simulated, phone verification off |
| Production build or Vercel without credentials | Simulated, phone verification off, even with a code |
| One credential missing, or an unreadable key | Phone verification off, the panel says the setup is wrong |

The panel shows a notice in every mode except live.

## Set up the application

1. In the [Vonage dashboard](https://dashboard.vonage.com), create an application.
2. Choose **Generate public and private key**. `private.key` downloads once and cannot be
   downloaded again. Keep it outside the repository.
3. Enable the **Verify** and **Messages** capabilities.
4. Put the Application ID in `VONAGE_APPLICATION_ID` in `.env.local`.
5. Put the key, as base64 on one line, in `VONAGE_PRIVATE_KEY_BASE64`. On macOS this copies it to
   the clipboard without showing it:

   ```sh
   base64 -i ~/Downloads/private.key | tr -d '\n' | pbcopy
   ```

6. Check them. No message is sent. Needs Node 22.18 or later.

   ```sh
   npm run check:vonage
   ```

Base64 is not encryption. Never commit the key and never put it in a `NEXT_PUBLIC_` variable.

## Account balance and sending restrictions

Checked on 2026-11-28:

- Balance: checked, the account has credit. The amount is in the dashboard.
- Test numbers: none configured.
- `npm run check:vonage`: credentials accepted.
- No real message has been sent, so delivery is untested.

To confirm before the first real SMS:

- A [trial account sends only to registered test numbers](https://api.support.vonage.com/hc/en-us/articles/204014853-How-do-I-add-test-numbers-during-my-Vonage-API-trial).
  The dashboard showed no trial notice and no test number section, but only a real message
  will show whether delivery is restricted.
- Spain requires
  [sender names to be registered with the CNMC](https://api.support.vonage.com/hc/en-us/articles/26815427978396-Spain-Sender-ID-Alias-Registration-for-SMS-and-RCS)
  from 2026-09-15. The effect on Verify messages to `+34` numbers is not confirmed.
- The price of a verification to Spain.

Messages sent in live mode spend the balance. With both credentials in `.env.local`, requesting a
code on `/login` is live: leave them empty to work with the simulated code.
