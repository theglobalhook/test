# The Global Hook — current implementation status

## Implemented in this update
- Replaced the raw JSON product/category/review editor with guided admin forms.
- Product form includes title, slug, subtitle, single price, compare-at price, combo pack price/piece lists, formatted description, product images, video, ordered how-to steps with optional image/video, and the requested SEO/social fields.
- Product SEO title, H1, meta description, primary/secondary keywords, search intent, canonical URL override (same-site only), indexing, image alt, social image, and Open Graph fields are carried into storefront metadata.
- Category form includes name, slug, phone image, desktop image, introduction, SEO title, meta description, primary keyword, and indexing. Responsive category images and introductions are used on the shop category view.
- ImageKit signed uploads are retained for product/category media and instruction-step media.
- Product/category publishing continues to use the existing Firestore-to-SQLite catalogue sync. Sample seed products are hidden unless `TGH_ALLOW_SEED_CATALOG=true` is explicitly enabled.
- Added a dismissible 5% storewide promotion popup and server-side 5% order discount.
- Added COD as the default checkout method. Razorpay appears as an additional method only when its key ID, key secret, webhook secret, and production HTTPS URL requirements are met.
- Added public order lookup using order ID plus checkout phone number. Admin order status/tracking updates now update local SQLite orders as well as matching Firestore orders.
- Review submission now asks signed-in customers to verify an order ID first and only allows a review when that exact order is Delivered and contains the product. COD and Razorpay delivered orders qualify.
- Review bulk imports require an order ID for every review and reject records unless the order is Delivered for the selected product. Imported reviews remain unapproved until moderated.
- Existing wishlist, guest checkout, customer account, cart, recent order history, analytics tracker, and ImageKit setup are retained.

## Not complete / production release blockers
- Coupon creation exists in admin, but coupon redemption/validation in checkout is not yet wired. The automatic 5% offer is active independently.
- Combo pack data is saved with the product, but the storefront cart/checkout does not yet price selected combo variants. Single-price purchasing remains the live cart behavior.
- The existing analytics dashboard shows order/revenue summaries and daily analytics buckets; a complete attributed visitor/conversion funnel still needs implementation and validation.
- Guest review posting is not enabled; customers must sign in and verify their delivered order ID.
- The existing SQLite architecture still requires one Node.js 24+ host with a durable writable volume mounted at `TGH_DATA_DIR`. Do not deploy on ephemeral serverless storage or multiple independent replicas.
- Razorpay prepaid checkout is not available with the supplied environment values because no `RAZORPAY_WEBHOOK_SECRET` was supplied and the provided store URL is localhost. Configure a newly rotated webhook secret and the real HTTPS domain before enabling Razorpay. COD remains available meanwhile.
- A full Node 24+ dependency install, typecheck, production build, browser journey, COD flow, Razorpay flow, webhook replay test, and end-to-end security test remain required before launch.

## Security
Credentials pasted into chat must be rotated/revoked before production use. Do not put service-account private keys, ImageKit private keys, Razorpay secrets, or Meta access tokens in source code, ZIP archives, or client-side variables. Keep `.env.local` private and out of version control.


## Follow-up admin runtime and workflow fixes
- Moved admin form fields and ImageKit upload controls to stable top-level React components. This prevents controlled inputs from being remounted on each keystroke, so text entry keeps focus.
- ImageKit upload handlers now retain the file input reference before awaiting uploads, avoiding `currentTarget` becoming null after asynchronous work.
- Product SEO title, H1, meta description, primary keyword and slug receive sensible fallbacks from the product details when left blank.
- Combo pricing and piece-count fields are optional; empty values remain empty arrays and pass the existing validation.
- The promotional offer is now a dismissible strip immediately below the sticky navigation instead of a blocking modal.
- Admin orders include status-count filters, today/yesterday/3-day/7-day/custom date filters, priority-status sorting and newest/oldest sorting.
- Newsletter subscribers are read from the SQLite table used by the storefront subscription endpoint and can be removed from the admin list.
- Storefront products sort by their creation timestamp; category collections sort newest inserted first.
- The custom-design reference-image picker now has a clearer call-to-action and upload affordance.
- TypeScript/TSX syntax transpilation checks passed. A full Next.js typecheck/build and end-to-end Firebase/ImageKit verification still require Node.js 24+, installed dependencies and the operator's rotated environment credentials.

## Review serialization, repeat reviews and payment choices (2026-12-12)
- Cloned every `node:sqlite` review row into a plain JavaScript object before passing review props from Server Components to Client Components. This addresses the Next.js null-prototype serialization runtime error seen on the home and product pages.
- Added a forward migration that removes the old one-review-per-user/product unique constraint while retaining existing reviews. Multiple reviews are now allowed after at least one delivered order containing the product.
- Signed-in customers have their delivered orders checked automatically; the product review form no longer asks for an order ID. Guest users are asked to sign in. Server-side eligibility is rechecked at submission and a per-account rate limit remains in place.
- Rebuilt the product review section with a rating summary, clickable five-star selector, verified-purchase markers, review cards, optional customer photos and success/error feedback.
- Admin bulk review JSON now requires a customer `name` in each review record, and that name is retained for publication. The delivered-order and selected-product validation remains enforced.
- Added Razorpay payment modes: `partial` charges ₹100 (or the order total if below ₹100) online and records the remaining balance as due on delivery; `razorpay` charges the full order total; `cod` remains available. Order snapshots retain paid-online and due-on-delivery amounts.
- Razorpay checkout options are available in development when the server key ID and secret are configured. Production additionally requires the existing `RAZORPAY_WEBHOOK_SECRET`, HTTPS store URL and live key prefix. The webhook secret remains necessary for production webhook verification.
- Added `data-scroll-behavior="smooth"` to the root HTML element to address the Next.js scroll-transition warning.
- Validation performed: all 64 TypeScript/TSX files passed TypeScript transpilation syntax checks; SQLite review-table migration and repeat-review insertion passed a SQLite test; verified that spreading a `node:sqlite` row creates a plain object. A full Next.js typecheck/build was not run because this archive has no installed `node_modules` and the available runtime is Node 22 while this project requires Node 24+.

## Cloud catalogue, custom design inbox, and unseen order badge (2026-12-12)
- Storefront home, shop, product detail, account product data, and sitemap now read published products from Firestore instead of depending on a per-instance SQLite catalogue. This fixes admin-published products disappearing when a different serverless instance handles the storefront request.
- Cart and wishlist requests hydrate a published Firestore product into the local SQLite cache before validating it, preserving the existing cart/payment code path.
- Custom design submissions are now written to the Firestore `customDesigns` collection with the customer name, phone, occasion, full design brief, additional details, status, timestamp, and ImageKit reference URL. Existing SQLite custom requests are merged into the admin list for backward compatibility.
- The admin custom-design list now shows the submitted design information and a clickable reference-image preview.
- Added a per-admin Firestore inbox watermark and a 30-second unread-order poll. The Orders navigation item shows a numeric badge for orders received since the last time that admin opened the Orders section; opening Orders marks the current inbox as seen.
- Validation performed: TypeScript syntax parsing across all 64 TS/TSX files reported zero parse errors. Full Next.js build/typecheck was not run because dependencies are not installed in this archive and the available runtime is Node 22 while this project declares Node >=24.


## Checkout, category and storefront refinements (2026-12-12)

- Removed the previous automatic 5% cart-wide discount. Partial COD and full prepaid now receive a 5% payment discount; COD does not. The discount is applied to subtotal and displayed in the checkout breakdown.
- Partial COD collection now follows the requested tiers using the pre-discount order value to select the tier and the discounted payable total as the calculation base: 50% below ₹100; 20% from ₹100 through ₹200; 15% above ₹200 through ₹500; flat ₹100 above ₹500. The balance remains due on delivery.
- Checkout payment labels and order confirmation now show the actual advance rather than a fixed ₹100. Added the three-step order journey and confirmation-call reassurance.
- Homepage customer guestbook now randomizes the full approved customer review set and always includes the guestbook invitation and orders link.
- Homepage Shop by collection tabs are now category-driven (the six core flower types plus categories represented by published products), rather than the former fixed marketing collection names.
- Admin product editor now includes palette/colour, size, hand-shaped materials, category selection from configured categories, occasion checkboxes, and image previews. Category/occasion editor supports type, image uploads, background colour/gradient, text colour, live style preview and generated SEO defaults. Coupon editor includes minimum order value, maximum discount, usage limits and validity dates.
- Syntax transpilation passed for all TypeScript/TSX files. Full Next build/typecheck not run because this runtime is Node 22 while the project requires Node 24 and dependencies are not installed.
- Remaining integration work: customer-side coupon discovery/application and admin payment-method toggles are not yet wired end-to-end; category artwork styling is stored in admin but not yet rendered dynamically across all six homepage flower-type cards.
