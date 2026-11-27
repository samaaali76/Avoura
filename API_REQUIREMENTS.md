# AVORA — Route E-commerce API Coverage Audit

Audit date: 2026-11-27. Source: the [original Route E-commerce Postman documentation](https://documenter.getpostman.com/view/5709532/2s93JqTRWN). The documentation page is dynamically rendered and its direct reader view has no text; endpoint names and request examples were cross-checked against its indexed Postman documentation and the matching public Route collection. This inventory counts each distinct documented method + path once. `:id`, `:cartId`, etc. denote path variables.

**API host:** `https://ecommerce.routemisr.com`. The app's default base is `https://ecommerce.routemisr.com/api/v1`; `VITE_API_BASE_URL` overrides it. The documented v2 routes are on `/api/v2` and are not called by AVORA. JSON requests set `Content-Type: application/json`; protected v1 operations send `token: <session token>` (v2 Cart additionally documents Bearer Token authorization and a `token` header).

## Complete endpoint comparison

“In AVORA” distinguishes service declarations from a real UI callsite. “Test status” distinguishes source inspection from live/API and browser evidence; no authenticated test account was provided and no order or payment was submitted.

| Endpoint | Method | In Documentation | In AVORA | Actual UI Usage | Test Status | Notes |
|---|---|---|---|---|---|---|
| `/api/v1/categories` | GET | Yes; query `limit`, `page`, `keyword` | Implemented and called | Home, category directory, shop filter options | Public live/browser checks recorded in prior audit | List response normalized from `data` envelope or array. |
| `/api/v1/categories/:id` | GET | Yes; path `id` | Implemented and called | Category detail route | Public live/browser checks recorded in prior audit | Detail response normalized. |
| `/api/v1/subcategories` | GET | Yes; query `limit` | Implemented, not called | None | Not tested | Standalone subcategory page is not in assignment. |
| `/api/v1/subcategories/:id` | GET | Yes; path `id` | Implemented, not called | None | Not tested | Standalone subcategory detail page is not in assignment. |
| `/api/v1/categories/:categoryId/subcategories` | GET | Yes; path `categoryId` | Implemented and called | Category detail | Public live/browser checks recorded in prior audit | UI filters returned entries to the selected parent because upstream records were observed with mismatched parent category. |
| `/api/v1/brands` | GET | Yes; query `limit`, `keyword` | Implemented and called | Brand directory, shop filter options | Public live/browser checks recorded in prior audit | Public listing. |
| `/api/v1/brands/:id` | GET | Yes; path `id` | Implemented and called | Brand detail route | Public live/browser checks recorded in prior audit | Public detail. |
| `/api/v1/products` | GET | Yes; documented query examples include `limit`, `sort`, `fields`, `price[gte]`, `price[lte]`, `page`, `keyword`, `brand`, `category[in]` | Implemented and called | Home shelves, catalog/search/filter/sort/pagination, brand/category results, related products | Public live/browser checks recorded in prior audit | API query strings are passed through; empty results remain empty. Prior audit recorded inconsistent keyword matches from upstream. |
| `/api/v1/products/:id` | GET | Yes; path `id` | Implemented and called | Product detail | Public live/browser checks recorded in prior audit | Public detail. |
| `/api/v1/auth/signup` | POST | Yes; JSON `{name,email,password,rePassword,phone}` | Implemented and called | `/register` | UI validation observed; API success not tested | No test registration submitted. |
| `/api/v1/auth/signin` | POST | Yes; JSON `{email,password}` | Implemented and called | `/login` | UI/guest guards observed; API success not tested | Requires credentials. |
| `/api/v1/auth/forgotPasswords` | POST | Yes; JSON `{email}` | Implemented and called | `/forgot-password`, step 1 | Code path inspected; API flow not tested | Requires a real account and email delivery. |
| `/api/v1/auth/verifyResetCode` | POST | Yes; JSON `{resetCode}` | Implemented and called | `/forgot-password`, step 2 | Code path inspected; API flow not tested | Requires delivered reset code. |
| `/api/v1/auth/resetPassword` | PUT | Yes; JSON `{email,newPassword}` | Implemented and called | `/forgot-password`, step 3 | Code path inspected; API flow not tested | No reset performed. |
| `/api/v1/auth/verifyToken` | GET | Yes; `token` header | Implemented and called | Session restoration in store context | Guest/guard behavior observed; valid token not tested | Invalid-token handling exists; successful verification requires a real token. |
| `/api/v1/users/changeMyPassword` | PUT | Yes; `token` header; JSON `{currentPassword,password,rePassword}` | Implemented and called | `/change-password` | Form/guard inspected; API not tested | Requires an authenticated account. |
| `/api/v1/users/updateMe/` | PUT | Yes; `token` header; JSON `{name,email,phone}` | Implemented and called | Account profile form | Source path inspected; API not tested | Requires an authenticated account. |
| `/api/v1/users` | GET | Yes; query `limit`, `keyword` | Missing | None | Not tested | User/admin listing; not relevant to shopper assignment. |
| `/api/v1/wishlist` | GET | Yes; `token` header | Implemented and called | Wishlist page and user-data refresh | Guest state observed; authenticated response not tested | Handles products and wishlist rows containing `productId`. |
| `/api/v1/wishlist` | POST | Yes; `token` header; JSON `{productId}` | Implemented and called | Product cards/detail wishlist action | Guest sign-in guard observed; authenticated mutation not tested | Requires account. |
| `/api/v1/wishlist/:productId` | DELETE | Yes; `token` header; path `productId` | Implemented and called | Wishlist removal and toggle action | Source path inspected; authenticated mutation not tested | Requires account. |
| `/api/v1/addresses` | GET | Yes; `token` header | Implemented, not called | None | Not tested | No address-book page; checkout accepts shipping details inline. |
| `/api/v1/addresses/:id` | GET | Yes; `token` header; path `id` | Implemented, not called | None | Not tested | Address detail helper only. |
| `/api/v1/addresses` | POST | Yes; `token` header; JSON `{name,details,phone,city}` | Implemented, not called | None | Not tested | No address-book UI; not a listed requirement. |
| `/api/v1/addresses/:id` | DELETE | Yes; `token` header; path `id` | Implemented, not called | None | Not tested | No address-book UI; not a listed requirement. |
| `/api/v2/cart` | POST | Yes; `token` header, Bearer token authorization, JSON content type; body `{productId}` | Missing | None | Not tested | Documented v2 add-to-cart variant. AVORA uses the complete v1 cart operation set; v2 is an alternate API version, not an additional assignment operation. |
| `/api/v1/cart` | POST | Yes; `token` header; JSON `{productId}` | Implemented and called | Product add-to-cart action | Guest guard observed; authenticated mutation not tested | App reads returned cart envelope. |
| `/api/v1/cart/:productId` | PUT | Yes; `token` header; JSON `{count}` | Implemented and called | Cart quantity controls; product detail quantity add flow | Source path inspected; authenticated mutation not tested | Count is passed as a number. |
| `/api/v1/cart` | GET | Yes; `token` header | Implemented and called | Cart page and store refresh | Guest/empty state observed; authenticated cart not tested | Expects populated cart data. |
| `/api/v1/cart/:productId` | DELETE | Yes; `token` header | Implemented and called | Remove a cart line | Source path inspected; authenticated mutation not tested | Requires account. |
| `/api/v1/cart` | DELETE | Yes; `token` header | Implemented, not called | None | Not tested | Clear-cart helper exists but no clear-all UI action. |
| `/api/v1/reviews/:reviewId` | GET | Yes; path `reviewId` | Missing | None | Not tested | Reviews are additional to the stated assignment; product ratings are read from product records. |
| `/api/v1/reviews/:reviewId` | PUT | Yes; `token` header; JSON `{review,rating}` | Missing | None | Not tested | Owner-only review edit; not an assignment requirement. |
| `/api/v1/reviews/:reviewId` | DELETE | Yes; `token` header | Missing | None | Not tested | Owner/admin review deletion; not an assignment requirement. |
| `/api/v1/orders/:cartId` | POST | Yes; `token` header; JSON `{shippingAddress:{details,phone,city}}` | Implemented and called | Cash checkout | Wiring inspected; deliberately not executed | Sends only the documented shipping-address fields. Would create a real order. |
| `/api/v1/orders/` | GET | Yes; `getAllOrders`; docs example has no explicit headers or query/body | Implemented and called | Admin account → `/admin/orders` → `api.allOrders` | Source wiring inspected; requires administrator token; live response not tested | Sends authenticated `token` header. Admin UI gate checks role from API user/JWT; server authorization remains authoritative. The provided Postman example documents no response body, so actual response shape needs live admin verification. |
| `/api/v1/orders/user/:userId` | GET | Yes; `token` header; path `userId` | Implemented and called | Orders page | Guest guard observed; authenticated result not tested | Requires account ID and an authenticated session. |
| `/api/v1/orders/checkout-session/:cartId` | POST | Yes; `token` header; query `url=<frontend return URL>`; JSON `{shippingAddress:{details,phone,city}}` | Implemented and called | Online checkout | Wiring inspected; deliberately not executed | Sends the documented shipping-address body, creates a payment session; requires a real cart and provider. |
| `/api/v2/orders/:cartId` | POST | Yes; `token` header; JSON `{shippingAddress:{details,phone,city,postalCode}}` | Missing | None | Not tested | Documented v2 cash-order variant. Not required in addition to the implemented v1 cash flow. |

**Inventory count: 39 distinct documented method/path entries.** The inventory includes the documentation's v1 and v2 variants. Query combinations and path-variable examples are one endpoint each. The dynamic Postman document has no readable direct text rendering; the original collection and its indexed request definitions were used as the endpoint inventory source. The [matching Route collection index](https://www.postman.com/supply-physicist-71661888/my-workspace/documentation/0ln2smz/route-e-commerce-app) exposes the v1 shopper request groups, while the [original document](https://documenter.getpostman.com/view/5709532/2s93JqTRWN) additionally indexes the Cart v2, Reviews, and Orders folders.

## Coverage totals and assignment relevance

- **26 endpoint entries implemented and wired to a real UI/store callsite**: seven catalog paths, eight auth/profile paths, three wishlist paths, four v1 cart paths, and four order/payment paths.
- **7 endpoint entries implemented as API methods but not called by a page/action**: standalone subcategory list/detail, four address-book methods, and v1 clear cart.
- **6 endpoint entries missing from AVORA**: user listing, v2 add-cart, three review operations, and v2 cash order.
- **0 missing required assignment operations identified.** All assignment categories have concrete service and UI paths. This is implementation coverage only; protected flows remain unverified end to end.
- **Intentionally unused: 13 documented endpoint entries**: seven implemented helpers without UI callsites and six missing endpoints that are outside scope or alternate versions. This is the reasoned total, not an additional status category; statuses remain mutually exclusive (26 + 7 + 6 = 39).
- **Successfully tested API endpoints: 7 in the preceding project audit** — `GET /categories`, `GET /categories/:id`, `GET /categories/:categoryId/subcategories`, `GET /brands`, `GET /brands/:id`, `GET /products`, and `GET /products/:id`. These are prior audit results, not fresh probes in this task. No authenticated endpoint or transaction was confirmed in this audit.

## Requirements, headers, payloads, and response handling

- Public catalog reads use GET. The catalog list routes accept optional query parameters as listed above. Product query values are passed through from the UI; result and pagination metadata are normalized without inventing records.
- Signup and signin send the exact documented JSON bodies. Password recovery uses the documented POST, POST, PUT sequence; password change and profile update use authenticated PUT requests.
- Wishlist and cart mutations use the documented JSON product/count payloads and the `token` header. Store responses are followed by refreshes where the UI needs current state.
- Cash and online order creation are POST requests with a `token` header. Checkout only shows confirmation after a successful cash API response; online checkout redirects only if the API response contains a checkout URL. No success is synthesized.
- `src/api.ts` rejects failed HTTP responses and API payloads marked `status: error` or `status: fail`, including an API failure returned with a successful HTTP status. Pages expose loading/empty/error states. Error branches were not fault-injected during this audit.
- Complete response schemas are not documented for every endpoint. Protected response shapes and payment provider outcomes require real test credentials; no assumptions should be treated as verified API behavior.

## Limitations

- No test account, reset code, or authenticated session was supplied. Login/register success, protected reads/mutations, password operations, and personal orders are not end-to-end verified.
- Cash order and online checkout calls were not made to avoid creating a real order or payment session.
- No browser session or viewport sweep was possible during the final audit: browser control was unavailable, and the local Vite server exited with `EACCES` while connecting to the Console Ninja extension. Prior visual evidence is historical and does not verify the current working tree.
- The package does not define an automated test script. `npm run build` is the available project verification command.
- Reviews, address-book CRUD, administrator endpoints and alternate v2 mutations are not in the original university requirements. No customer-facing UI has been added for them.
