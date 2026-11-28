# Security

This is a devnet prototype. Do not use it with real funds.

## Rules

- Secrets live only in `.env.local` or the hosting provider, and are read only on the server.
- Nothing secret goes in `NEXT_PUBLIC_` variables.
- The app never asks for, stores or logs private keys or seed phrases.
- The server builds transactions; amounts and destinations never come from the browser.
- A payment is accepted only after on-chain verification of reference, mint, destinations and amounts.
- Row Level Security is enabled on every table.

## Reporting

Please use GitHub private vulnerability reporting on this repository instead of a public issue.
