# Local environment notes

The uploaded ZIP did not include `.env.local`, so this delivery does not contain a copy of your private credentials. Keep `.env.local` in the project root on your own machine and keep it out of Git and shared ZIPs.

When `TGH_PAYMENT_MODE` is not set, the server selects Razorpay automatically when its credentials are ready; otherwise it keeps checkout available with COD. Full Prepaid and Partial Payment are shown only when `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are valid for the current environment and the corresponding Admin → Payment Settings switches are enabled. In production, configure a live Razorpay key, webhook secret, and real HTTPS `TGH_SITE_URL` (or `NEXT_PUBLIC_STORE_URL`). If Razorpay is incomplete, the quote endpoint remains available and only the online choices are hidden; it must not take down the entire checkout.

Your supplied values did not include `RAZORPAY_WEBHOOK_SECRET`, and the supplied store URL was localhost. Therefore COD is the available checkout method until you configure the Razorpay webhook secret and production HTTPS domain. The webhook secret must be created in the Razorpay dashboard; do not invent one.

Rotate every private credential that was pasted into chat before launch. The Firebase web API key is a client-side project identifier; the Firebase Admin private key, ImageKit private key, Razorpay secret, Meta CAPI access token, and CAPI worker secret are private credentials and must be replaced.
