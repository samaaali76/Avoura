# AVORA — University Assignment Compliance Audit

Audit date: 2026-11-27. This audit maps the supplied final-project feature list to concrete routes and API callsites. “Implemented” means code/UI wiring exists; it does not imply protected or transaction flows succeeded against the live API. The original course rubric was not supplied, so this is not a certification against any additional rubric criteria.

## Requirement mapping

| University requirement | Implementation status | Relevant route/page and call chain | API endpoint + method | Testing status | Remaining issues |
|---|---|---|---|---|---|
| Login | Implemented; API result unverified | `/login` form → `api.signin` → token/session store | `POST /api/v1/auth/signin` | Form and guest guards inspected/browser observed; no test credentials | Successful login/token response needs real account. |
| Register | Implemented; API result unverified | `/register` form → `api.signup` → token/session store | `POST /api/v1/auth/signup` | Local required/confirmation validation checked; no account submitted | API registration needs a controlled test email/account. |
| Forgot Password | Implemented; API flow unverified | `/forgot-password` steps 1–3 → `forgotPassword`, `verifyResetCode`, `resetPassword` | `POST /api/v1/auth/forgotPasswords`; `POST /api/v1/auth/verifyResetCode`; `PUT /api/v1/auth/resetPassword` | Form sequence inspected; no reset email/code used | Needs real account, delivered reset code, and API email support. |
| Change Password | Implemented; API result unverified | Protected `/change-password` form → `api.changePassword` | `PUT /api/v1/users/changeMyPassword` | Guest redirect observed; authenticated mutation not tested | Requires test account and current password. |
| Homepage | Implemented | `/` → category/product shelves | `GET /api/v1/categories`; `GET /api/v1/products` | Public data/rendering checked in prior browser audit | No required feature gap identified. |
| Products | Implemented | `/products`, `/shop` → productsPage; query string → API | `GET /api/v1/products` | Prior audit records listing, filters, sorting, pagination and empty results; keyword request sent | Keyword behavior was inconsistent upstream in prior audit; query is not locally simulated. |
| Product Details | Implemented | `/product/:id` → `api.product`; related listing uses products endpoint | `GET /api/v1/products/:id`; `GET /api/v1/products` | Public detail and gallery checked in prior audit | Authenticated cart/wishlist actions require credentials. |
| Brands | Implemented | `/brands` → `api.brands` | `GET /api/v1/brands` | Public listing checked in prior audit | No required feature gap identified. |
| Brand Details | Implemented | `/brand/:id` → `api.brand`; products load by brand query | `GET /api/v1/brands/:id`; `GET /api/v1/products` | Public detail/results checked in prior audit | Existing API catalog data may contain inconsistent classification. |
| Categories | Implemented | `/categories` → `api.categories` | `GET /api/v1/categories` | Public listing checked in prior audit | No required feature gap identified. |
| Category Details | Implemented | `/category/:id` → category detail, category subcategories, category products | `GET /api/v1/categories/:id`; `GET /api/v1/categories/:categoryId/subcategories`; `GET /api/v1/products` | Public detail flow checked in prior audit | UI filters mismatched parent rows because upstream subcategory data was inconsistent. |
| Cart — Display | Implemented; protected data unverified | StoreContext `reloadUserData` → cart; `/cart` reads context | `GET /api/v1/cart` | Guest/empty behavior observed; authenticated cart not tested | Requires account with cart data. |
| Cart — Add | Implemented; protected mutation unverified | Product card/detail → shared add action → `api.addCart` | `POST /api/v1/cart` | Guest sign-in guard observed; no authenticated mutation | Requires account. |
| Cart — Remove | Implemented; protected mutation unverified | `/cart` line Remove → `api.removeCart` | `DELETE /api/v1/cart/:productId` | Call path inspected; no authenticated mutation | Requires account. |
| Cart — Update | Implemented; protected mutation unverified | `/cart` quantity buttons → `api.updateCartQuantity` | `PUT /api/v1/cart/:productId` | Call path inspected; no authenticated mutation | Requires account. |
| Wishlist — Display | Implemented; protected data unverified | StoreContext refresh → `api.wishlist`; `/wishlist` | `GET /api/v1/wishlist` | Guest state observed; signed-in result not tested | Requires account. |
| Wishlist — Add | Implemented; protected mutation unverified | Product card/detail action → `api.addWishlist` | `POST /api/v1/wishlist` | Guest guard observed; signed-in mutation not tested | Requires account. |
| Wishlist — Remove | Implemented; protected mutation unverified | Wishlist/product action → `api.removeWishlist` | `DELETE /api/v1/wishlist/:productId` | Call path inspected; signed-in mutation not tested | Requires account. |
| Online Payment | Implemented; session flow unverified | `/checkout` → `api.onlineOrder`; sends shipping address and redirects only on API-provided checkout URL | `POST /api/v1/orders/checkout-session/:cartId?url=<frontend-origin>` with JSON `{shippingAddress:{details,phone,city}}` | Source path inspected; endpoint not executed | Needs authenticated populated cart and provider session; no payment attempted. |
| Cash Payment | Implemented; order flow unverified | `/checkout` → `api.cashOrder`; confirmation only after API response | `POST /api/v1/orders/:cartId` | Source path inspected; endpoint not executed | Needs authenticated cart/address; no order was submitted. |
| Orders Page | Implemented; protected result unverified | `/orders` → requires user ID → `api.orders` | `GET /api/v1/orders/user/:userId` | Guest guard observed; authenticated history not tested | Requires valid account ID and order history. |

## Endpoint inventory totals

The complete 39-entry endpoint table, exact documented request details, UI usage status, and endpoint-level test status are maintained in [API_REQUIREMENTS.md](./API_REQUIREMENTS.md). The additional documented `GET /api/v1/orders/` operation is also wired to `/admin/orders` for administrator accounts; it is supplementary to the university’s customer order history requirement.

- **26/39 documented endpoints are implemented and connected to actual callsites.** This is wiring coverage, not a claim that all 26 were successfully exercised live.
- **7 are implemented as service helpers but have no UI callsite:** standalone subcategory list/detail, four address-book operations, and clear cart.
- **6 are absent from the code:** user list, v2 add-cart, three review operations, and v2 cash-order variant.
- **Missing required university operations: none identified.** Missing endpoints are admin-only, review features outside the brief, or documented alternate v2 routes. Existing v1 shopper APIs cover the required operations.
- **Live API success recorded in a preceding project audit: 7 public endpoint paths** — `GET /categories`, `GET /categories/:id`, `GET /categories/:categoryId/subcategories`, `GET /brands`, `GET /brands/:id`, `GET /products`, and `GET /products/:id`. These are historical results, not freshly probed or revalidated during this final audit. Protected endpoint success is not confirmed. No live endpoint probes were made during this final audit.

## Additional API operations and assignment relevance

- `GET /subcategories` and `GET /subcategories/:id`: helpers are declared but there is no standalone subcategory requirement or page.
- `GET/POST/DELETE /addresses` and `GET /addresses/:id`: helpers exist, but checkout captures shipping details inline and the assignment does not require address-book CRUD.
- `DELETE /cart`: helper exists but there is no clear-all action and clear-all is not explicitly required.
- `GET /users`: administrative list operation, not a shopper assignment feature; not exposed. `GET /orders/` is now available on `/admin/orders` behind an administrator UI role gate.
- v2 cart add and v2 cash order are documented alternate-version operations. AVORA uses the documented v1 cart/order API set; switching a single operation would mix API versions and risks response-shape inconsistency.
- Three review endpoints are documented but reviews are not required. Product rating values are sourced from returned product records; no review success or local mock review data is created.

## Known limitations and evidence boundaries

- No credentials were provided. Login/register API success, token restore with a valid token, protected cart/wishlist/profile/password operations, personal order history, and administrator all-orders are not end-to-end verified.
- Password recovery requires an actual reset email and code. No password was changed.
- Cash order and online checkout endpoints were deliberately not called to avoid creating a real order or payment session. Their source wiring was inspected only.
- The shared client handles non-2xx responses and API `status: error`/`status: fail` payloads; `Load` surfaces loading, error, and retry UI. Error branches were not fault-injected during this audit.
- The dynamic [original Postman documentation](https://documenter.getpostman.com/view/5709532/2s93JqTRWN) has no readable direct text rendering for the browser reader. Its indexed request definitions and matching public collection were used to enumerate methods/paths. Consult `API_REQUIREMENTS.md` for the source note.
- Responsive CSS breakpoints and route-specific styles were inspected. No fresh visual/responsive browser checks were possible during the final audit: browser control was unavailable and local Vite startup failed with `EACCES` while connecting to Console Ninja. Historical viewport checks should not be treated as verification of the current working tree.

## Build and test results

- `npm run build`: passed after the all-orders integration (`tsc -b` and Vite production build; 2,165 modules transformed).
- `npm run`: confirmed only `dev`, `build`, and `preview` scripts are defined. No lint or automated test script is available; `npm test` was therefore not run.
- No order, payment, registration, password reset, or authenticated mutation was submitted in this audit.

## Overall assignment assessment

Every listed assignment area has a route/action and documented API call wired in the existing architecture. Public catalog pages have prior live/browser evidence. Protected features and transaction flows remain **implemented but not end-to-end verified**, so assignment implementation coverage is complete in code, while verified runtime compliance is partial pending credentials/API conditions. No wholly missing assignment feature was found in source inspection.
