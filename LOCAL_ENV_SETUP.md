# Local environment notes

The uploaded ZIP did not include `.env.local`, so this delivery does not contain a copy of your private credentials. Keep `.env.local` in the project root on your own machine and keep it out of Git and shared ZIPs.

The storefront now defaults to COD when `TGH_PAYMENT_MODE` is not set. The checkout can show Razorpay alongside COD only when the existing `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` values are configured. In production, `NEXT_PUBLIC_STORE_URL` (or `TGH_SITE_URL`) must be your real HTTPS domain, not `http://localhost:3000`.

Your supplied values did not include `RAZORPAY_WEBHOOK_SECRET`, and the supplied store URL was localhost. Therefore COD is the available checkout method until you configure the Razorpay webhook secret and production HTTPS domain. The webhook secret must be created in the Razorpay dashboard; do not invent one.

Rotate every private credential that was pasted into chat before launch. The Firebase web API key is a client-side project identifier; the Firebase Admin private key, ImageKit private key, Razorpay secret, Meta CAPI access token, and CAPI worker secret are private credentials and must be replaced.
