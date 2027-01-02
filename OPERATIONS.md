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
- Shared codes are limited per normalized email and market. Order counts exclude cancelled orders and span markets. Shared codes do not enforce inactivity, delivery, consent or abandonment. Keep the discount modest. The coupon field and delivery must be enabled in storefront settings. Use the message body to describe eligibility. The coupon line, link and unsubscribe footer are appended automatically.
- Delivery is best effort. Each scheduled job scans up to six subscribers and six requested reminders. The scheduler can run daily in quiet periods. Do not promise delivery at a precise time.

### Growth tools

- Marketing → Marketing automations. Select the market first. Each flow runs only after enabling it and saving changes. The workflow shows the trigger, prior order and spend filters, wait time, test split, channel and optional second message. The second message uses the first body with a new subject. Wait 24–120 hours. A purchase ends the sequence. Only one pending follow-up is stored per subscriber. Use follow-ups only when the subscriber requested ongoing contact.
- Use the email designer to move four blocks with drag and drop or the arrow buttons. Choose a recommendation SKU or leave it blank for up to three in-stock items prioritizing the last category and excluding the last basket. The design controls the HTML email. WhatsApp uses a pre-approved template.
- A second subject enables a deterministic approximately equal test split per message. Compare loaded results manually. Unique codes are valid for seven days for the subscriber email. Referrals are the exception. The sender shares a code with new customers. The sender cannot redeem it. Each friend can use it on the first order. No cash or credit is paid to the sender.
- Add-ons → Resend. Enable, configure API key and verified sender and check the scheduled worker. Use a key with read permissions if you want delivery status. A send-only key can leave deliveries unknown. Cart and checkout use email. Consent and opt-out apply to all automated channels.
- Add-ons → Twilio. Enable and save the account SID and token. Enter SMS and WhatsApp numbers in E.164 format, including +. Use a dash for an unused sender and a dash for an unused WhatsApp template. Supply an approved Content SID for WhatsApp with variables 1 through 5 for subject, body, offer, tracked link and unsubscribe link. Messages may incur charges. Use only supported destinations and authorized senders. Verify in a separate test store before enabling production flows.
- Audience & performance → Subscriber preferences. Provide evidence of email permission and check SMS or WhatsApp only with channel-specific authorization. This replaces optional preferences. Birthday is MM-DD in UTC. Anniversary uses the first non-cancelled purchase date. Schedule annual flows within the first 23 hours of the day. A watch stores one SKU and its current price and stock per subscriber. Price alerts compare against that baseline. Stock alerts require initial stock of zero. Re-register to watch again.
- Refresh performance as owner. Load batches of 12 stored messages for the last 90 days. Clicks mean links visited at least once and can include automated link checks. Sales use delivered orders with session attribution or an otherwise unattributed personal code. Enter actual spend per flow for the same period. ROAS divides loaded attributed revenue by manual spend. This does not import ad invoices. Delivery status is queried for email only. Use Twilio logs for SMS and WhatsApp.
- The historical model uses up to 3,000 recent delivered orders per market. It compares recency, purchase count and spend with up to twelve nearest historical customers at a 90-day cutoff. It needs at least five historical examples. The projection is spend to date plus expected 90-day revenue. It is not a validated estimate of unlimited lifetime profit.

## Content and browser updates

Pages includes nine draft templates. Complete every bracketed business instruction and have the wording reviewed for each market. Contact displays the store email and opens the visitor's mail application. Blog supports an article list, details, categories, author, cover, date, SEO and linked translations. Display date is editorial metadata. Set Publish automatically on a draft to schedule publication through the scheduled worker. Arrange content blocks uses blank lines to separate blocks. Comments are opt-in for each post. Save the post, then use Load comments to approve, hide or delete submissions. New public submissions expire after 30 days if left unreviewed. Only Published entries are public. Permalinks changes the three URL bases. Default bases redirect to the current ones. Provide your own redirects when changing an already customized base or slug.

### Languages and regions

Open Languages. Choose the active languages and save. The default must remain active. To switch it, activate the replacement first. Choose an enabled market as default region and a store time zone for product and editorial scheduling. Existing schedules retain their UTC instant. A saved visitor preference takes precedence while active. Existing products keep their original language. Products created in the editor and new pages and posts use the default language. Keep product SKUs stable because translated content shares prices and inventory by SKU.

Use Translation dashboard to select an active target, filter missing entries, create a manual draft, compare source text and review changes before publishing. A disabled translation stays stored. Reactivate it to edit it. Unschedule drafts before disabling a language if they should remain private after reactivation.

For Google, enable Cloud Translation API and billing, restrict the key to that API, install and enable Google Translate in the marketplace and save the key there. Save the active languages before translating. A translation request sends the selected text to Google. Auto-translation applies only to newly saved default-language sources and creates drafts. Existing translations require review. Refresh with Google replaces translated fields in the editor after confirmation. A failed provider call can interrupt saving. Disable automatic targets to work manually.

Use Admin interface translations for registered labels. Search English source labels and edit the target fields manually, or keep English active and translate up to ten empty fields per request. Save settings. Additional languages use English for untranslated interface text. This editor does not localize checkout controls or rewrite existing customer data.

### Marketing experiments

Automatic subject selection is off by default. Enable it for an email flow with a second subject. Selection examines up to 1,000 recorded trial sends per experiment, waits for at least 100 per arm aged one day and requires a two percentage point click rate lead. The decision lasts 90 days. Editing subject or body starts a separate experiment. This is a click-based rule, not a statistical significance test. Campaign-level budgets remain manual. Account spend is available through separate reporting add-ons.

Alerts enables a permission button in the store footer. Visitors must choose to subscribe. Push uses the private vault and scheduled worker, sending a latest-update notification in batches of ten. A newer publication can replace an outstanding batch. Browsers may block or delay notifications. Use Check delivery status to see accepted and failed service requests. Turning alerts off stops processing future updates. Visitors can also revoke permission in their browser settings.

## Connections and email

- Media uses short-lived Google tokens unless Drive renewal is configured. Set the web client ID in Settings and the authorized JavaScript origin to the exact store origin. Add https://intcentauriusmall.pages.dev/api/drive-return to authorized redirect URIs for this deployment. Use your own origin if self-hosting. In Marketplace install and activate Drive renewal. Save the matching Google OAuth client secret in its credential form, then open Media and connect once. This connects the owner workspace. Staff cannot retrieve the grant. Reconnect when Google revokes or expires the grant. Disconnect in the Drive panel before removing renewal credentials.
- Email builder is a direct navigation item. Select a market and flow, edit subject and body and reorder the four design blocks. Save changes. Campaigns lists market-specific tracking links. Use Add missing presets for a new market. Link tracking and automation activation are separate actions.
- Custom SMTP accepts a DNS hostname without a scheme, port 465 implicit TLS or 587 STARTTLS, login, app password and plain sender email. Save verifies AUTH LOGIN and does not send mail. When configured, SMTP takes priority over Resend. SMTP delivery receipts are not imported. Check the provider logs for actual delivery. Disable other email providers to prevent fallback if SMTP is disconnected.

## Sales and content workflows

- Sales → Customers → Add customer saves a contact without a purchase. The No orders yet segment lists these records. The email is the profile key and stays fixed when editing. Marketing permission is managed separately. Select a customer to edit details, view order history, or start an order with their saved address. Updating a customer does not change existing order addresses.
- Sales → Orders → Create order. Choose a market before selecting products. Changing markets clears the current products and discount after confirmation. Search customer names or email addresses, or enter delivery details directly. Save draft to resume later from the same screen. Drafts do not reserve inventory. Calculate total checks the server quote. Place COD order asks for confirmation before creating the order and deducting stock.
- Online store → Pages or Blog. Preview before publishing. The content editor supports bold, italic, headings and list items with plain-text formatting. Change visibility to Published and save to make content public. For products use Catalog → Products and check publishing status and selected markets.
- Catalog and profile changes use the existing catalog revision. Refresh before retrying if another administrator has saved an update. Customer profiles and order drafts share the catalog storage limits.

### International stores

Languages has separate searchable lists for default language, default region, store time zone and Add language. Search by name or code. Selecting a default activates it on save. Only active languages are offered in content translation. The source and target must both be saved as active. Google Cloud coverage varies. Use manual translation for unsupported pairs. The full catalogue includes historical and uncommon languages and is not a set of pretranslated user interfaces.

Markets and currencies supports country and currency search. Keep the markets you actually serve enabled. Existing stores keep their saved selection. A region alone does not configure shipping, tax, payment processing or carrier coverage. Add per-market product prices, inventory, policy links and a delivery fee before accepting orders. Enter prices manually when rates are missing. Antarctica has no assigned currency and checkout is disabled there. Online payment restrictions still apply.

The data snapshot uses Debian iso-codes, ICU 76, and zoneinfo. See ISO-NOTICE.txt and ISO-LICENSE.txt. Regenerate with python world-data.py on a compatible system and review currency exceptions in world.mjs before releasing. Run node test-world.mjs in addition to npm test.

### Reporting and launch checks

Use Add-on marketplace to install one spend add-on per advertising network. Activate the add-on, open its setup guide and save reporting credentials in the private vault. Meta requires an ad account ID and token with ads_read. Google Ads requires a developer token, numeric customer ID, OAuth client and refresh credentials. For direct access enter - for manager ID. TikTok requires advertiser ID and reporting access. Catalog credentials are separate. Use Sync ad spend to check the account and compare the same dates with the source dashboard. The scheduler requests the previous 30 complete date labels daily, using UTC for the date range. Providers can apply account time zones. Reports retain the original currency, with no cross-account conversion or attribution to email flows. Last successful results expire after 35 days. Review the report timestamp if access expires. Changing credentials isolates the previous cached report.

Google Translate settings can check supported active language codes without translating store content. In Languages, search interface labels, review the count and select Translate all missing labels to send the filtered subset in groups of ten. Provider billing may apply. Stop after this batch retains completed results for review. Save settings before leaving the page.

In Markets and currencies, the simulator uses current draft settings, market, SKU, quantity and city for a local COD quote. It does not call carriers, process payments or validate tax obligations. Run node test-spend.mjs for fixture-based provider checks. Run browser-reporting.py against local-test.mjs for interface checks.
