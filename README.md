# The Global Hook

The original handmade-flower storefront design and assets are preserved. The App Router is at the project root (`app/`); shared source remains in `src/`.

## Runtime requirements

- Node.js 24 or later.
- Firebase Authentication (Google provider), Firestore and a Firebase Admin service account.
- ImageKit account.
- Razorpay live account and configured webhook.
- A single persistent Node.js host with durable storage for SQLite at `TGH_DATA_DIR`. The current storefront commerce database is SQLite-backed; this release is not suitable for ephemeral serverless filesystems or multiple independent replicas.

## Setup

1. Create a new `.env.local` from `.env.example` and enter freshly rotated credentials. Do not paste secrets into source files or commit `.env.local`.
2. For local development only, use a development environment and a local data directory.
3. Install dependencies with Node.js 24+ (`npm install` regenerates the lockfile).
4. Run `npm run dev`.
5. Visit `/admin/login` and sign in with the Google account whose verified email exactly matches `ADMIN_EMAIL`.
6. Publish products and categories in the admin console. In production, sample seed catalogue data is disabled by default.

## Razorpay production configuration

Set `TGH_PAYMENT_MODE=razorpay`, `TGH_DEMO_ACCOUNT=false`, `TGH_ALLOW_SEED_CATALOG=false`, `TGH_SITE_URL` and `NEXT_PUBLIC_STORE_URL` to the same HTTPS domain. Configure the matching live Razorpay key ID, server key secret and webhook secret. The webhook URL is `/api/payments/webhook`; enable `payment.captured` and `order.paid`, and enable automatic capture. Production refuses to start payment flows with demo mode or a test key.

## Important scope note

This is a production-oriented release candidate, not a certification that every commerce workflow is production complete. In particular, partial COD with ₹100 advance, Firestore/SQLite order unification, full custom-request admin integration, coupon checkout, Meta CAPI, refunds and full E2E validation remain outstanding. Read `IMPLEMENTATION_STATUS.md` and `PRODUCTION_RELEASE_CHECKLIST.md` before launch.

## Scripts

- `npm run dev` — development server
- `npm run typecheck` — Next.js type generation and TypeScript check
- `npm run build` — production build
- `npm run test:journey` — customer journey test
- `npm run test:ui` — UI journey test
- `npm run test:gateway` — payment gateway test
