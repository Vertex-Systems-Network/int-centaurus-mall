# Store operations

Use the owner account and select a market first. All configuration uses the existing catalog revision and order records. No additional database setup is required. Changes in Operations apply to future events. Keep the owner key private and stable.

## Sales and stock

- Operations → Bundles. Choose one SKU and a quantity above one for a multipack or add several different components. Include each component, set a saving in market currency and save. Only active products with sufficient market stock appear in storefront bundle offers. Each complete set earns the saving, capped at the set price. Stock is deducted from components. The best eligible automatic merchandise offer wins. Entering a manual code replaces this selection.
- The shipping combination checkbox applies across the whole store. Only unlimited automatic shipping discounts combine with merchandise discounts. Shipping codes and stored credit remain exclusive. See the order total before charging. This is not arbitrary coupon stacking.
- Operations → B2B catalogs. Use the billing contact's email, a percentage and minimum unit count. Choose permitted SKUs or leave empty for all active products. Select the account at Point of sale, enter delivery details and calculate the company COD order. These are owner-assisted orders. No public wholesale pricing is exposed.
- Point of sale records walk-in cash receipts as Delivered. Review amount and change, collect cash, then record once. Use Print receipt before Next sale. No card terminal or automatic cash drawer integration. Stock follows the existing market allocation order. Walk-ins do not create customer segments.
- Inventory → Locations & stock history. Use a keyboard scanner configured to send Enter, or enter a unique barcode or SKU. Select source, destination and quantity, then receive the transfer once the goods arrive.

## Customer service

A successful web checkout displays a private, signed receipt link valid for 90 days. Keep the link private. No separate customer login is required. Keep it to check tracking and request a full cancellation before shipping or a full return after delivery. The store can still process partial returns from Orders. Receipts cannot be retrieved with an order number alone.

In Operations → Review queue, check the reason and shipping status first. Approval is a decision only. Complete the cancellation or confirm goods received to restore stock. Handle settlement separately and check automatic refund configuration before issuing a manual refund. Never refund twice.

For abandoned bags, activate Resend, configure the sending account and record prior subscriber consent. The checkout reminder requires a separate opt-in. The scheduled job waits an hour, checks for a matching order, and uses an encrypted seven-day cart record. It sends no buyer details in the link. The shopper confirms merging available items at current prices. A working scheduler, private KV and verified sender are required.

## Rules, segments and reports

Configure a trigger, one threshold and a tag, review or task. New orders and lifecycle updates run enabled matching rules. Tags are recorded on the order. Review flags are simple heuristics for rapid orders, prior problems and large quantities. They do not constitute a provider fraud score or automatically reject orders. The queue processes the oldest 250 open records.

Segments and reports use up to the latest 1,000 orders per market and exclude cancelled and returned orders. Totals include pending orders. Segments group by email. Enable Sales analytics to use Reports. Save a group, time window, order count and minimum value. Expand a result to filter and export JSON. Customer exports are private.

## Hosted apps

Marketplace → Hosted apps accepts a developer's HTTPS embed page on a separate origin. Review the publisher, URL and version. Install disabled, then activate and launch. The provider needs to allow framing by your deployment and support an opaque sandbox origin. Only scripts are enabled. No privileged Admin API bridge, storage access grant or credentials are supplied. A launched provider receives a normal browser request. Never enter store keys inside an app. Close, disable or uninstall to remove access. To update, edit the URL, increase the version and re-activate after review. Community reports remain data-only definitions.

## Verification

Run npm run check. With a fresh local-test.mjs process and a local Chromium executable set in ICM_CHROMIUM, run python browser-test.py. Restart the local test process before python browser-operations.py. The second check uses local sample products, a cash sale, bundle checkout, customer cancellation and restocking. Do not point these tests at production.
