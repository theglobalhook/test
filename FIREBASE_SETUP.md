# Firebase / admin deployment notes

## Required services and environment

The project keeps `.env.local` outside the distributable archive. Copy your original file to the project root without changing its existing values. The Firebase server adapter expects `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`; the browser Google Auth flow uses the existing `NEXT_PUBLIC_FIREBASE_*` variables. The primary admin claim is restricted to the exact verified Google email in `ADMIN_EMAIL`.

ImageKit uploads use `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT`, `NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY`, and `IMAGEKIT_PRIVATE_KEY`. The authenticated `/api/imagekit-auth` endpoint returns short-lived upload signatures; do not expose the private key in browser code.

## First administrator

1. Enable Google as a sign-in provider in Firebase Authentication.
2. Confirm `ADMIN_EMAIL` is the exact Google account that should own the store.
3. Deploy the Firestore rules and indexes in `firestore.rules` and `firestore.indexes.json`.
4. Sign in at `/admin/login` using that Google account. The server verifies the Firebase ID token and claims the single `system/primaryAdmin` record in a Firestore transaction. Registration for another UID is rejected thereafter.
5. The admin API checks revoked ID tokens and the active `admins/{uid}` record on every request.

## Data collections

`products`, `categories`, `orders`, `customDesigns`, `reviews`, `enquiries`, `newsletter`, `coupons`, `admins`, `system`, `analyticsDaily`, and `analyticsSessions`.

All direct browser Firestore reads and writes are denied. Privileged operations must go through the authenticated server API.

## Important implementation boundary

The original storefront and checkout still use the SQLite-backed domain layer in `src/lib/db.ts` and `src/lib/payments.ts`. The new Firebase admin API is an additive backend foundation; it does **not yet migrate existing customer carts, checkout, orders, product catalogue, custom design submission, customer accounts, or review eligibility from SQLite into Firestore**. Do not deploy this build as a completed Firebase commerce migration.

The current `.env.local` supplied with the project did not include `RAZORPAY_WEBHOOK_SECRET` or `TGH_PAYMENT_MODE`; the existing Razorpay code requires the webhook secret and defaults to demo mode. Configure the webhook secret in the Razorpay dashboard and add it locally before enabling live Razorpay payments. No secret values have been copied into this archive.
