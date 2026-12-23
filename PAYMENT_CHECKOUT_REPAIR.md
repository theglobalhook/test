# Checkout repair notes

## Changes in this package

- The checkout quote endpoint no longer fails with HTTP 503 solely because `TGH_PAYMENT_MODE=razorpay` is selected while Razorpay credentials are incomplete. It falls back to COD for the quote response; `availablePaymentMethods()` continues to hide Full Prepaid and Partial Payment unless the Razorpay credentials are ready and the Admin payment switches are enabled.
- Creating a Full Prepaid or Partial Payment attempt still requires `razorpayReady()`. This does not bypass gateway validation or mark an unpaid order as paid.
- Unhandled API exceptions are now written to the server terminal with a `[store-api]` prefix. The browser still receives a safe message without private configuration values.
- The Guestbook decorative coordinates in this source are already rendered with fixed three-decimal precision (`toFixed(3)`) to keep server and browser styles deterministic.

## Important API-version note

This source tree implements checkout with `GET /api/quote`, `POST /api/checkout/start`, and `POST /api/checkout/verify`. It does not implement `GET /api/checkout-draft/:id`. If the running terminal continues to show requests to `/api/checkout-draft/:id`, the local server/browser is using a different or older source version. Stop all Next.js dev servers, use this ZIP as one complete project (do not merge individual files into the old copy), clear `.next`, and restart.

## Razorpay requirements

- Development: matching `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` for the same Razorpay test/live mode.
- Production: live key pair, webhook secret, and the actual HTTPS `TGH_SITE_URL` (or `NEXT_PUBLIC_STORE_URL`).
- Enable `cod`, `partial`, and `razorpay` individually in Admin → Payment Settings. The checkout only displays enabled methods; online methods additionally require valid gateway credentials.
- Never commit or share `.env.local` or server secrets.

## Run locally

Use Node.js 24 or newer (the project declares `node >=24`). On Windows PowerShell, from the project root:

```powershell
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
npm ci
npm run typecheck
npm run test:journey
npm run test:gateway
npm run dev
```

Do not run `npm audit fix --force` as a blanket repair. Review `npm audit` output first; forced fixes may upgrade Next.js/React or other dependencies across breaking versions.

## Verification status

The source changes are applied. A complete install/build and live Razorpay transaction could not be run in this environment: it has Node.js 22.16.0 while this project requires Node.js 24+, and dependency installation did not finish. Live Firestore, Razorpay credentials, webhook delivery, and browser checkout therefore still need verification in the user's configured environment.
