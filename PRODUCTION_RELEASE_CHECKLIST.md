# The Global Hook — production release gate

This codebase now fails closed instead of offering the local payment simulator in a production build. It requires `TGH_PAYMENT_MODE=razorpay`, a live `rzp_live_` key ID, an HTTPS `TGH_SITE_URL` (and `NEXT_PUBLIC_STORE_URL`), the server-side key secret, and a Razorpay webhook secret. Browser payment verification checks the HMAC signature and then independently fetches the payment from Razorpay and requires `captured` status, exact order ID, INR currency and exact amount. Webhooks verify the raw-body signature and use the event ID for deduplication.

## Required before accepting real orders

1. Rotate every credential pasted into the chat: Firebase service-account private key, Razorpay live key secret, ImageKit private key, Meta access token, and any other exposed token. Revoke old credentials. Do not reuse them.
2. Add the newly rotated values to the hosting provider's encrypted environment settings. Never commit `.env.local` or production secrets.
3. Set `TGH_PAYMENT_MODE=razorpay`, `TGH_DEMO_ACCOUNT=false`, `TGH_SITE_URL=https://<real-domain>`, and `NEXT_PUBLIC_STORE_URL=https://<real-domain>`.
4. Set `RAZORPAY_KEY_ID=rzp_live_...`, `RAZORPAY_KEY_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID` to the matching public key ID, and `RAZORPAY_WEBHOOK_SECRET` to the webhook secret generated in Razorpay. Configure automatic capture and a webhook endpoint at `https://<real-domain>/api/payments/webhook` for `payment.captured` and `order.paid` events.
5. In Firebase Authentication, enable Google provider and add the exact production domain to Authorized domains. In Firestore, deploy `firestore.rules` and `firestore.indexes.json`. Configure the primary admin Google email before the first admin claim.
6. In ImageKit, rotate the private key, set the endpoint/public key/private key, and restrict upload permissions as appropriate.
7. Use a persistent Node.js 24+ host with a durable writable volume mounted at `TGH_DATA_DIR`. The existing storefront, checkout, customer accounts, orders and customer reviews still use SQLite. Do not deploy this current architecture to an ephemeral/serverless filesystem or multiple replicas sharing no common database.
8. Run `npm install` (then commit the generated lockfile and use `npm ci` for subsequent reproducible deployments), `npm run typecheck`, `npm run build`, `npm run test:journey`, and `npm run test:gateway` in the target Node 24+ environment. Complete live Razorpay test transactions and webhook replay tests before switching DNS/traffic.

## Scope that is still not production-complete

- The Firestore admin collections for products/categories/reviews/orders are not yet the source of truth for the existing SQLite-powered storefront. Publishing a Firestore product from the admin does not automatically publish it in the customer shop. A transactional catalogue/order/review migration is still required.
- Partial COD with a ₹100 advance, COD balance collection, refunds/refund reconciliation, and associated admin accounting are not implemented. The current Razorpay checkout is full online payment only.
- The customer sign-in screen now offers Google only and the API verifies Firebase ID tokens before creating/reusing the local customer account. Customer order ownership remains in SQLite, not Firestore.
- The custom flower studio is reduced to occasion, design description, optional additional details, one optional reference image, then name and phone. The request is stored in SQLite; admin Firestore custom-design records are not yet unified with it.
- The admin editor is a generic structured JSON editor. Guided catalogue management, stock reservation, publication workflow, SEO preview/generation, review moderation and storefront cache invalidation remain to be completed.
- Meta Pixel/CAPI end-to-end event instrumentation, coupon application in checkout, customer order tracking integration, analytics attribution, newsletter consent/unsubscribe/export, and complete automated security/E2E coverage remain incomplete.

**Do not describe this release as fully production-ready until the outstanding integration and migration work above is completed and the target-host build/tests pass.**
