# Store operations

Use the owner account and select a market first. All configuration uses the existing catalog revision and order records. No additional database setup is required. Changes in Operations apply to future events. Keep the owner key private and stable.

## Sales and stock

- Operations → Bundles. Choose one SKU and a quantity above one for a multipack or add several different components. Include each component, set a saving in market currency and save. Only active products with sufficient market stock appear in storefront bundle offers. Each complete set earns the saving, capped at the set price. Stock is deducted from components. The best eligible automatic merchandise offer wins. Entering a manual code replaces this selection.
- The shipping combination checkbox applies across the whole store. Only unlimited automatic shipping discounts combine with merchandise discounts. Shipping codes and stored credit remain exclusive. See the order total before charging. The separate multi-code setting allows up to ten distinct manual codes separated by commas. Discounts apply in entry order to the remaining eligible line amounts. Only one shipping code is allowed. Credit stays separate.
- Operations → B2B catalogs. Use the billing contact's email, a percentage and minimum unit count. Choose permitted SKUs or leave empty for all active products. Select the account at Point of sale, enter delivery details and calculate the company COD order. These are owner-assisted orders. An authorized buyer can also use the private link described below.
- Point of sale records walk-in cash receipts as Delivered. Review amount and change, collect cash, then record once. Use Print receipt before Next sale. Use Stripe Terminal as described below for supported readers. Automatic cash drawer control is not included. Stock follows the existing market allocation order. Walk-ins do not create customer segments.
- Inventory → Locations & stock history. Use a keyboard scanner configured to send Enter, or enter a unique barcode or SKU. Select source, destination and quantity, then receive the transfer once the goods arrive.

## Customer service

A successful web checkout displays a private, signed receipt link valid for 90 days. Keep the link private. No separate customer login is required. Keep it to check tracking and request a full cancellation before shipping or a full return after delivery. The store can still process partial returns from Orders. Receipts cannot be retrieved with an order number alone.

In Operations → Review queue, check the reason and shipping status first. Approval is a decision only. Complete the cancellation or confirm goods received to restore stock. Handle settlement separately and check automatic refund configuration before issuing a manual refund. Never refund twice.

For abandoned bags, activate Resend, configure the sending account and record prior subscriber consent. The checkout reminder requires a separate opt-in. The scheduled job waits an hour, checks for a matching order, and uses an encrypted seven-day cart record. It sends no buyer details in the link. The shopper confirms merging available items at current prices. A working scheduler, private KV and verified sender are required.

## Rules, segments and reports

Configure a trigger and primary threshold, then add up to eight more conditions. Match any or all. Add ordered tasks, tags or reviews on the success path and optional actions on the otherwise path. New orders and lifecycle updates run enabled matching rules. Tags are recorded on the order. Review flags are simple heuristics for rapid orders, prior problems and large quantities. They do not constitute a provider fraud score or automatically reject orders. The queue processes the oldest 250 open records.

Segments and reports aggregate the full market order history on the server, retrieve groups 500 at a time and exclude cancelled and returned orders. Totals include pending orders. Segments group by email. Enable Sales analytics to use Reports. Save a group, time window, order count and minimum value. Expand a result to filter and export JSON. Customer exports are private.

## Hosted apps

Marketplace → Hosted apps accepts a developer's HTTPS embed page on a separate origin. Review the publisher, URL and version. Install disabled, then activate and launch. The provider needs to allow framing by your deployment and support an opaque sandbox origin. Only scripts are enabled. The iframe receives no automatic API credentials or browser storage grant. Optional server credentials are separate. A launched provider receives a normal browser request. Never enter store keys inside an app. Close, disable or uninstall to remove access. To update, edit the URL, increase the version and re-activate after review. Community reports remain data-only definitions.

## Verification

Run npm run check. With a fresh local-test.mjs process and a local Chromium executable set in ICM_CHROMIUM, run python browser-test.py. Restart the local test process before python browser-operations.py. The second check uses local sample products, a cash sale, bundle checkout, customer cancellation and restocking. Do not point these tests at production.

## Private wholesale orders

In Operations → B2B catalogs, save the company, eligible products, email, minimum quantity and discount. From an active catalog create a private link. It expires in seven days and issuing another replaces it. Share only with authorized buyers. Possession is sufficient to view company pricing and place COD orders. Revoke immediately if disclosed. There is no separate buyer password. After the buyer opens the link its token is removed from the address bar. Reopen the original link to start another session.

## Partner API

Install a hosted app from Marketplace, review the vendor and grant only the scopes it needs. Inventory write requires inventory read. Save, activate and issue a private key. Store this key in the partner's backend secret manager. Do not place it in a browser, iframe, URL or public repository. Reissuing replaces the previous key. Keys expire after 30 days. Use Revoke access for immediate removal.

POST JSON to the store path `/api/partner` with headers `Content-Type: application/json` and `Authorization: Bearer <private-key>`. The key determines the market.

- `{"action":"inventory.read"}` returns the catalog revision and market stock by SKU.
- `{"action":"inventory.write","sku":"SKU-1","stock":12,"rev":25}` sets absolute stock. Replace the example fields with a verified SKU, quantity and current revision. On HTTP 409 refresh stock and reconcile changes before resubmitting.
- `{"action":"sales.read"}` returns order counts and totals by status. Sales analytics must be active.

HTTP 403 indicates a missing permission, disabled service, expired key or revoked access. There is no unrestricted admin impersonation or customer export.

## Stripe reader and risk

1. Confirm reader hardware, supported country, currency and merchant eligibility with Stripe. Enable Stripe in Marketplace using sandbox credentials first. Configure the existing Checkout webhook for online orders.
2. Register a compatible internet-connected reader in the correct Stripe location. Use a simulated reader first. See [Stripe Terminal API](https://docs.stripe.com/api/terminal/readers/process_payment_intent).
3. Under Operations → Point of sale calculate a walk-in sale, open Stripe Terminal, enter the reader ID and send once. Inventory is reserved. Only a verified successful payment with matching reference, amount and currency marks the sale delivered.
4. Refresh payment after the buyer uses the reader. Reopen Point of sale to reconcile pending transactions after a disconnect. Check the Dashboard before retrying. Cancel an unpaid transaction to release stock. Leave the integration enabled until reconciliation completes.
5. Online card checkout reads the latest charge outcome when available. Elevated or highest risk adds a manual review flag. An unavailable score does not imply low risk. COD uses local signals only.

Run browser-wholesale.py on a separate fresh local test server to exercise private checkout and revocation. All payment tests use simulated providers.

## Marketing automations

Choose the market, then Marketing → Marketing automations. Edit one or more flows, preview the email, then use Save changes. New presets start off. Saving the first plan for a market replaces the previous generic checkout reminder there. Turn on Unfinished checkout if you want to continue offering reminders. Saving an enabled flow makes its percentage code usable even if email delivery is unavailable. Set the percentage to zero for email alone. Disabling or renaming a code invalidates it immediately, including in older messages.

- Set the free delivery threshold in market currency. Zero disables it. The bag and server use the merchandise subtotal before coupons, tax and delivery. Test just below the threshold and at the exact amount.
- Enable the mail add-on, configure Resend and the sender, and verify the scheduled worker and vault. Record a consenting subscriber with evidence in the mail settings for the selected market. Do not import order addresses as subscribers. Test only with a controlled recipient. Unsubscription suppresses email. Automated messages use a 24-hour cooldown per address. Scheduled broadcasts are separate.
- Welcome uses new subscriber registration time and no previous orders. Repeat, refill, win-back, loyalty and feedback use the latest non-cancelled order's market and creation date. Its current status must be Delivered. The send window lasts 72 hours after the delay. Existing subscribers without a recorded market need order history for order-based flows.
- Cart and checkout reminders require an explicit request and matching subscription. A checkout request supersedes a pending cart request. Orders placed since the request suppress recovery. Recovery links last seven days. Prices and stock are checked again at checkout.
- Codes are shared across recipients and limited per normalized email and market. Order counts exclude cancelled orders and span markets. Codes are not unique tokens and do not enforce inactivity, delivery, consent or abandonment. Keep the discount modest. The coupon field and delivery must be enabled in storefront settings. Use the message body to describe eligibility. The coupon line, link and unsubscribe footer are appended automatically.
- Delivery is best effort. Each scheduled job scans up to six subscribers and six requested reminders. The scheduler can run daily in quiet periods. Do not promise delivery at a precise time.
