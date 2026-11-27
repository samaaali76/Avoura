# AVORA — Discover More. Live Better.

AVORA is a responsive multi-category e-commerce front end built with React, TypeScript, Vite, React Router, Context API, and Lucide React. The live Route E-commerce API supplies the catalog and documented shopper operations. AVORA keeps the returned product data intact rather than substituting fixture products.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```bash
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open <http://127.0.0.1:5173/>. `npm ci` is needed only when dependencies are not installed or need a clean reinstall. This workspace disables Console Ninja's automatic Vite support in `.vscode/settings.json`; the extension remains installed, but its Vite connection was triggering a local `EACCES` socket failure.

Build and preview with `npm run build` and `npm run preview`.

## API configuration

Copy `.env.example` to `.env.local` to configure the API root:

```env
VITE_API_BASE_URL=https://ecommerce.routemisr.com/api/v1
```

Requests, documented payloads, token handling, response notes, and route coverage are listed in [API_REQUIREMENTS.md](./API_REQUIREMENTS.md). Protected requests use the API's `token` header. Session tokens persist in browser storage; an existing PAPERO token key is migrated/read for continuity. API failures remain visible and are not hidden by local fixtures.

## Included pages and flows

- Home with API-backed category and product shelves
- Product catalog with API keyword search, brand/category and price filters, sorting, grid/list views, and pagination (see the live keyword-search limitation below)
- Product detail gallery, stock information, quantity selection, wishlist/cart actions, and related catalog results
- Brand and category directories and details
- API-backed register/login, password recovery/update, profile, and protected shopper routes
- API-backed cart and wishlist operations
- Cash order submission and Stripe checkout-session redirect when the API returns a session URL
- Order history and status display
- Administrator all-orders view at `/admin/orders` when the signed-in API account has an admin role
- Responsive navigation, contact/help route, and branded not-found state

The AVORA feature checklist and evidence boundaries are in [ASSIGNMENT_COMPLIANCE.md](./ASSIGNMENT_COMPLIANCE.md). The full final audit and submission readiness verdict are in [FINAL_AUDIT_REPORT.md](./FINAL_AUDIT_REPORT.md). Newsletter signup and contact messaging are not implemented as successful submissions because the supplied API does not document those endpoints.

For the outstanding hands-on checks, use [MANUAL_TEST_CHECKLIST.md](./MANUAL_TEST_CHECKLIST.md). Never use real payment details or submit a production order during verification.

## Final audit status

The endpoint inventory in [API_REQUIREMENTS.md](./API_REQUIREMENTS.md) accounts for all 39 distinct method/path entries in the referenced Route API documentation: 26 have an AVORA UI/store callsite, seven are service helpers without a UI callsite, and six are absent from the code (user listing, reviews, or alternate v2 operations). The supplied course feature areas have implementation paths, but protected flows and transactions are not certified end to end without real credentials. No order or payment was submitted. See [ASSIGNMENT_COMPLIANCE.md](./ASSIGNMENT_COMPLIANCE.md) and [FINAL_AUDIT_REPORT.md](./FINAL_AUDIT_REPORT.md) for evidence and limitations.

Prior project audit evidence includes public catalog, brand, category, product detail, sorting, filters, pagination, guest guards, registration mismatch validation, and responsive layout checks. Authentication success, protected cart/wishlist/profile/password mutations, password reset, personal order history, cash order creation, and online payment were not end-to-end tested. The prior live check recorded inconsistent keyword search results and misclassified catalog data returned by the API; AVORA does not replace these with fake responses.

## Deployment

Deploy on Vercel with build command `npm run build`, output directory `dist`, and install command `npm install`. Configure `VITE_API_BASE_URL` in the Vercel project settings if needed. The existing `vercel.json` rewrite supports direct React Router URLs. This is a front-end project; no backend or API secrets were added.

## Catalog note

The API serves a general Route marketplace catalog, not an AVORA-specific inventory. The storefront presents its real product, category, and brand data without relabeling records.
