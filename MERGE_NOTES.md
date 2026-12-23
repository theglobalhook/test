# UI + Main Project Merge Notes

This merged project uses the `global-hook` storefront UI as the presentation layer and retains the `test-master` application backend and administrative/API routes as the starting point.

## Merge choices
- Storefront route pages, shared visual styles, layout, and reusable UI components were taken from `global-hook`.
- Existing `test-master/app/api` routes, admin routes, and backend libraries were retained to avoid replacing the main project's server-side behavior.
- UI-only support components and support libraries (`checkout-model`, `bouquet-budget`, and `storefront-meta`) were added where required.
- Existing project environment files and credentials were not copied from either archive.

## Important validation note
The two archives have diverged API contracts, especially around the newer checkout/custom-order flows in `global-hook`. The main project's API and payment implementation were intentionally retained. Before production use, run `npm install`, `npm run typecheck`, and `npm run build`, then exercise sign-in, cart, checkout, custom orders, and payment flows with the configured environment. Some UI flows that call newer `global-hook`-specific endpoints may need API adapters to match the retained `test-master` backend.
