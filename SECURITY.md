# Security policy

## Supported versions

Only the latest release on `main` (deployed at https://evo-dev-solutions.netlify.app/agentoffice/) is supported.

## Reporting a vulnerability

Please **do not open a public issue**. Use GitHub's private vulnerability reporting
(_Security → Report a vulnerability_) on this repository. We aim to acknowledge reports within 72 hours.

## Design notes

- Static site, no backend, no cookies, no analytics.
- In the default **simulated** mode the app makes no network requests at all.
- The optional **real AI** mode calls `https://api.anthropic.com` directly from your browser with **your own API key**. The CSP only allows that origin (`connect-src 'self' https://api.anthropic.com`).
- The key is kept in memory. It is written to `sessionStorage` (this tab only, cleared when the tab closes) **only** if you tick "Keep the key for this browser tab only". It is never written to `localStorage`, never logged and never sent anywhere else.
- Calls are capped per run, and repeated errors switch the app back to simulated mode.
- All text rendered in the page, including model output, is HTML-escaped.
- Browser-side API keys are visible to anything running in your browser: use a key with a low spending limit, and revoke it if in doubt.
