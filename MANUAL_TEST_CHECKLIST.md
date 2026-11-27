# AVORA Manual Verification Checklist

Use a dedicated test account and non-production/test payment environment. Do not submit an order or payment against a real account or payment method. Record the date, browser, viewport, result, and any error for each check. “Not verified” is the correct result when API access or credentials are unavailable.

## Public storefront

- [ ] Homepage loads; category and product shelves show real API data.
- [ ] Main navigation, category menu, footer links, search icon, cart, wishlist, and account links navigate to the expected destinations.
- [ ] Products page loads; product count, cards, images, prices, and pagination are usable.
- [ ] Search submits a keyword and displays the API result or its honest empty/error state.
- [ ] Category, brand, and minimum/maximum price filters apply; Clear All resets them. Verify API-backed results rather than assuming a filter succeeded.
- [ ] Sorting and pagination update results and URL state as intended; browser Back/Forward restores filter state.
- [ ] Category and brand directories/details open and their product links work.
- [ ] Product detail loads title, image/gallery, price, stock, and category/brand data. Verify unavailable-image and API-error behavior.
- [ ] Product add-to-cart and wishlist actions either succeed for an authenticated test user or show the sign-in guard for a guest.

## Authentication and protected account flows

Needed: a dedicated Route API test account with a known email/password and access to its email inbox. Registration also needs an unused email address. Password recovery needs a deliverable reset email and the current reset code. Password change needs the account’s actual current password.

- [ ] Register with a new test email; verify required-field and password-confirmation errors, then verify the API response and sign-in state if the account is created.
- [ ] Log in with valid test credentials; verify invalid credentials show an error and a valid response creates a usable session.
- [ ] Reload while signed in; verify session restoration. Sign out and verify protected routes return to the guest state.
- [ ] Forgot password: request reset for the test email, enter the delivered code, and submit a new password. Verify each API response; do not infer email delivery from the UI alone.
- [ ] Change password using the correct current password and a test replacement; verify the API result, then sign in using the replacement. Do not repeatedly submit a guessed password.
- [ ] Account profile: save only supported fields with values that the API accepts; confirm success only after the API confirms it. The Route API has rejected unchanged/duplicate email values in prior use.
- [ ] Order history: with a valid signed-in user ID, confirm the `/orders/user/:userId` response and rendered state. A sign-in token alone may not supply the user ID required by the page.

## Cart and wishlist

Needed: signed-in test account and catalog products available to that account.

- [ ] Display cart and wishlist data from the API.
- [ ] Add a product, update cart quantity, remove an item, and verify each refreshed API state.
- [ ] Add and remove wishlist items and verify the API state after each action.
- [ ] Verify empty-cart and empty-wishlist states after clearing/removing the test data; verify error and retry UI with a controlled API/network failure if available.

## Checkout and orders — inspect only unless sandbox confirmed

Needed: authenticated test account with a populated test cart, valid shipping details, and explicit confirmation from the API/course owner that requests use a safe sandbox. Do not use real payment details or create a real order.

- [ ] Review checkout validation and the documented shipping payload (`details`, `phone`, `city`).
- [ ] Cash order: only if the API owner confirms a disposable sandbox/test environment, submit once with a test cart and verify the actual API response and resulting order. Otherwise leave unchecked; do not submit.
- [ ] Online checkout session: only if a provider test mode is confirmed, request a session and verify the API-provided redirect URL. Do not complete payment.
- [ ] Order history: check the test order appears only if a sandbox order was safely created. Admin all-orders requires a disposable admin account/token and a documented response.

## Layout and interaction checks

At each viewport, check horizontal overflow, sticky/navigation behavior, product-grid readability, forms, filter panel, buttons, focus visibility, and page footer:

- [ ] Mobile 375px
- [ ] Mobile 390px
- [ ] Mobile 430px
- [ ] Tablet 768px
- [ ] Laptop 1024px
- [ ] Desktop 1280px
- [ ] Desktop 1440px
- [ ] Keyboard tab/enter/escape for navigation, menus, forms, and dialogs.

## States and evidence

- [ ] Loading state appears while a slow request is pending and does not leave controls stuck afterward.
- [ ] Empty state appears for a valid empty catalog/cart/wishlist/order result.
- [ ] Error state appears for an API/network failure and retry works where offered.
- [ ] Success state is shown only after a successful API response; verify the resulting data/state rather than relying only on a toast.
- [ ] Record browser console errors and the relevant API status for any failure. Do not record secrets, passwords, reset codes, tokens, or payment details.
