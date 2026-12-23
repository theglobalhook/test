# Global Hook integration and repair notes

This project keeps the second archive (`global-hook`) as the storefront UI and restores the first archive (`test-master`) commerce/API and data services. The original second-archive layout, navigation, visual styling, storefront components, and checkout presentation are retained.

## Data and backend integration

- Home, shop, product, account, and occasion routes load the published catalogue and occasion data through the first project's Firebase Admin adapter.
- The first project's catch-all commerce API, admin API, admin console, SQLite cart/session/order/review logic, payment handling, Firebase authentication, and ImageKit upload authorization are retained.
- Product, cart, wishlist, checkout, account, order, custom-request, and review actions continue to use the first project's API contracts.
- `getPublishedCatalog` and `getPublishedProduct` now have explicit `Product` return types so Firebase catalogue records retain the strict `availability` union type and downstream pages/API handlers type-check correctly.
- The login route now narrows the user lookup before reading its fields.

## Product detail preservation

The second archive's product detail layout is retained. The detail section also restores the original product information requested: closed-by-default Description, Materials & Construction, Product Details, How to Use (when video/steps exist), Delivery & Timing, Care, and Returns accordions. The original customer review experience is present below the product, including verified-purchase labels, photo reviews, average rating, six-at-a-time pagination, and the eligibility-gated review form.

## Environment setup

Copy `.env.example` to `.env.local` and fill it with the existing private values from your own environment. Do not commit or share `.env.local`. Firebase Admin requires `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`; Google sign-in requires the `NEXT_PUBLIC_FIREBASE_*` values. ImageKit and live Razorpay settings are optional until those features are enabled.

The catalogue query only displays Firestore products with `status` set to `published` or `active`, valid HTTPS images, and a positive price. The project does not include private credentials or live customer data in the ZIP.

## Validation

All 108 TypeScript/TSX source files passed a syntax transpilation check. A full Next.js production build could not be run in this environment because package installation timed out and dependencies were not available locally. Run `npm ci` with Node 24+ and then `npm run build` on your machine to complete the production build validation. This archive does not claim that a live Firebase, ImageKit, or payment transaction has been tested.
