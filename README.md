# ICM admin · React 19

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and upgrades. The offline prototype below is historical.

# ICM Admin · Phase 1

## Aaj data entry kaise shuru karein

1. ICM-Admin.html (ya public/index.html) download karke ek fixed folder mein rakhein. Chrome mein double-click karke kholein. File ko move ya rename karne se saved data nazar aana band ho sakta hai. Incognito use na karein.
2. Products → Add product. Har variant ko alag SKU dein. English name, SKU aur category required hain. Arabic, descriptions, size/colour aur brand bhi enter kar sakte hain.
3. Market checkbox select karke price aur us country ke liye available units likhein. Agar stock shared hai to total units countries mein divide karein. Har country mein poora stock repeat na karein. Sale price optional hai. Market uncheck karke save karne par us market ka price aur stock hat jayega.
4. Photo ready na ho to Draft rakhein. Active ke liye HTTPS image link aur kam az kam ek market required hai. Google Drive file ka share link paste kar sakte hain. Preview file permissions par depend karta hai. Private documents share na karein. Automatic upload, link verification aur image cache abhi pending hain.
5. Save product. Duplicate se variant banate waqt SKU khaali aur stock zero hota hai. Inventory mein stock change karne ke baad har row ka Save dabayein. Low stock mein 0 se 5 units shamil hain.
6. Har session ke baad Backup → Download JSON backup. Is file ko browser se alag safe jagah rakhein. Excel ke liye CSV export hai. Import sirf JSON se hota hai. Merge se pehle duplicate SKU hata dein. Replace se purana catalogue overwrite hota hai.
7. Ye single-owner product workspace hai. Local data browser storage mein hai. Agar browser local files ka storage block kare to edits save nahi honge. Pehli entry ke baad reload karke verify karein. Customer details aur secrets catalogue mein na rakhein.

## Optional Neon + Cloudflare Worker setup

Use Node 24 and npm in this extracted folder. The standalone HTML and public/index.html are identical. Opening via HTTPS expects the included Worker API. Do not upload HTML alone to a static host.

1. Create a dedicated Neon Postgres database. Run schema.sql in its SQL editor. Keep the connection string private.
2. Run npm ci and npm test. This uses a temporary local Postgres runtime, not the live database.
3. For local testing create a private .dev.vars containing DATABASE_URL and ADMIN_KEY (each on its own line as KEY="value"). Generate a random key with a password manager, at least 32 characters. Never place secrets in public/, HTML, source control or chat. Run npx wrangler dev and open the localhost URL.
4. To deploy under your Cloudflare account, use npx wrangler login then npx wrangler deploy. Set both secrets via npx wrangler secret put DATABASE_URL and npx wrangler secret put ADMIN_KEY. Choose a unique Worker name in wrangler.jsonc first. The API rejects requests without valid configuration. Restrict admin access to the owner using Cloudflare Access before entering live data. This starter uses a single key, not Google OAuth or staff accounts.
5. Open the HTTPS Worker URL, unlock with ADMIN_KEY, then Backup → Import JSON → Merge new SKUs. Verify records after reload. No background sync with local file. Use the hosted workspace as the single source after migrating. Export before changing data or rotating credentials.
6. Run npm test for the API checks and npx wrangler deploy --dry-run for packaging. Tests use PGlite and a local timing comparison adapter. They do not verify external credentials or a deployed account.

The starter stores one revision-controlled JSONB snapshot (2,000 SKUs and 2 million serialized JS characters maximum). Separate normalized inventory tables, atomic checkout reservations, public listings, marketing and coupons are future work. Active is an internal status only. No storefront or feed is published by this app.

## Admin operations

Use Products to add a product type, barcode, private custom fields and a unique lowercase URL handle. Previous handles (up to 20) redirect when saved in the editor. Keep SKUs stable for existing orders. Product sitemap lives at /sitemap.xml. Select product rows to preview and apply market-specific bulk prices.

Collections supports up to ten All or Any conditions per rule. Rules evaluate on each storefront request, including market price and availability. Manual memberships remain separate.

Inventory allocations are subdivisions of the market stock. Unassigned units are used first, followed by locations in order. Returns and cancellations replenish the unassigned pool. Transfers are immediate book transfers. The latest 40 movements are stored per SKU and market. History starts with new changes and is not a permanent audit trail.

Media folders are library metadata. Batch deletion skips used items and never removes Drive files. Editing creates a new shared still image. Use Replace everywhere to switch product and design references.

Order item editing is owner-only before dispatch. Review current prices, current shipping and discounts before confirming. A COD invoice is a printable order record. It does not calculate tax or issue a fiscal invoice. Customer notes are owner-only in the catalog snapshot. Marketing follow-up segments use latest order dates, including cancelled orders. No automatic email is sent. Keep exports containing private notes secure.

## Business workflows

Install both root and react npm dependencies and run npm run check. The integration suite runs against disposable PGlite only. For browser QA use a fresh process running node local-test.mjs after building. Install Playwright for Python with Chromium and run python browser-test.py in a second shell. The runner uses a throwaway local database on loopback port 7123. Stop it after the test. ICM_CHROMIUM optionally selects a local browser executable.

- Apply schema.sql to enable Team. Owners create a key once. Team members always have buyer, order and report read access. Grant status changes, partial shipping, tracking changes and address changes individually. The API checks current actions per request. Refresh after changing access. Owner-only actions include refunds and order amendments.
- Business → Purchasing creates suppliers, purchase orders and receipts. Receipt updates weighted unit cost. Inventory → Locations supports immediate moves or tracked dispatch and receipt. Dispatch removes sellable units until receipt. Stock corrections must respect allocations.
- Business → Manual orders saves editable drafts and submits COD using current checkout pricing. Configure shipping first. Record shipments on confirmed orders and returned units on delivered orders. Review manual cash settlements separately. Use Print invoice and the browser's Save as PDF option.
- Business → Tax & invoices controls the rate per market and whether prices include tax. Default rate is zero. One rate covers delivery and discounted items. Set the store registration and invoice text before use. This is a configurable receipt, without government e-invoicing integration.
- Business → Reports uses delivered orders by creation month and market. Cost is captured at order or amendment time. Configure loyalty earning before checkout. Convert earned points to private bearer credit in Reports. Business → Rewards creates single-use vouchers or reusable merchandise credit. Codes are visible to authorized staff handling orders. Treat exports as private. Cancellations release usage and returned orders require manual review. Discount codes and credit share one checkout field.
- Business → Backups can store up to seven catalogue revisions in IndexedDB on this device. Reload the catalogue after enabling. Restore exported JSON with the existing product importer. Keep separate database and media backups.

## Marketing setup

1. Business → Rewards accepts public Google Analytics G- measurement ID, numeric Meta Pixel ID and alphanumeric TikTok Pixel ID. Never enter secrets here. Save empty fields to disconnect. No provider account is required for the remaining admin tools.
2. Confirm consent wording, vendor settings, site privacy information and applicable requirements before activating. Tags are off by default. Test in a private window with Allow, Decline and Tracking preferences. Each provider must be verified in its own test console. Use an authorized test order to verify the purchase event. COD purchase fires at order placement. Browser blocking can prevent events.
3. A shopper with a saved basket on the same device sees Resume checkout after one minute and for up to seven days. The reminder uses local storage and saves no buyer address. Marketing controls the follow-up delay. Customers → Follow-up due lists candidates. A template saved in Rewards can be opened for review in an email client. Verify consent before sending. No outbound scheduler or automatic email delivery is configured.

## Integrations and operations

Deploy dist/_worker.js as a Pages advanced-mode worker. Set DATABASE_URL, a long random ADMIN_KEY and the canonical HTTPS STORE_ORIGIN. Keep the original key securely backed up. Encrypted archives require that key. Use a separate environment for provider tests. Bind ICM_VAULT to a private KV namespace. Never share the namespace between stores.

Use the Integrations screen to see missing settings. A configured badge checks presence only. Production changes require redeployment. Use test accounts and inspect provider responses before enabling live actions.

### Backups

Deploy clock.mjs as a separate scheduled Worker with the same ICM_VAULT binding and canonical STORE_ORIGIN. Use a five-minute cron trigger. The clock skips database work after the daily archive when no frequent tasks are active. The clock initializes a random job token on its first run. Verify the last-run time, errors and backup listing in Integrations. Manual archives and automatic daily archives expire after 14 days. Encryption uses AES-GCM and a key derived from ADMIN_KEY. The archive must fit within 22 MB before encryption. Archives include catalogue settings, orders, staff metadata and activity history. Excluded data includes active sessions, staff credentials, media binaries, KV campaign queues and provider secrets.

Verify before recovery. Missing products can be added as drafts from the admin, preserving existing products and orders. For disaster recovery export a verified private copy to a trusted device. Initialize a fresh database with schema.sql, set RECOVERY_DATABASE_URL for that isolated target and run node restore-archive.mjs /private/path/archive.json. The importer refuses initialized or populated targets. Check counts, create fresh staff credentials and reconcile actual payments and stock before switching connections. Keep native database snapshots for complete branch recovery. Never commit backup files.

### Payments and shipping

Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET. Register POST /api/integrations/webhook for checkout.session.completed and checkout.session.expired. Hosted card checkout supports positive totals in AED, SAR and QAR. Other checkouts continue as COD. Pending orders reserve stock. Signed events verify the checkout ID, amount, currency and payment status. The clock checks older pending sessions. Returned or cancelled paid orders support full refunds. AUTO_REFUNDS=enabled explicitly enables automatic full refunds. Leave it unset for owner review. Check pending refunds in Stripe before marking any settlement final.

Use SHIPPO_TOKEN and SHIP_FROM_JSON containing a Shippo sender address, including country, zip, city, street1, name and phone. Confirm a test order. Check available service, destination and package dimensions, review the quote and confirm the label purchase. Review any ambiguous transaction directly with the carrier before retrying. The shipping service needs a separate COD collection arrangement. Carrier status does not automatically mark goods delivered.

### Email and inventory

Set RESEND_API_KEY and a verified MAIL_FROM. Record opt-in evidence in Integrations. Campaigns are queued for up to 500 existing opt-ins and release one recipient per clock run after the scheduled start. A checked reminder at checkout queues a same-device prompt for existing opted-in members after an hour if there is no newer order. Unsubscribe suppresses future delivery. Never upload contacts without appropriate permission. Review provider quotas before enabling.

For Google set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN with Merchant content scope, MERCHANT_ID and MERCHANT_SOURCE. For Meta use META_CATALOG_ID, META_VERSION and META_TOKEN with catalog management access. For TikTok use TIKTOK_APP_KEY, TIKTOK_APP_SECRET, TIKTOK_ACCESS_TOKEN, TIKTOK_SHOP_CIPHER and TIKTOK_SKUS_JSON. Example mapping is {"AE":{"ABC":{"product":"123","sku":"456","warehouse":"789"}}}. Use string IDs. Map only seller-authorized listings and the correct warehouse. TikTok updates existing quantities. Google and Meta submit active listings. Review removed products separately. Run a manual batch before configuring AUTO_SYNC, for example google:AE,meta:AE,tiktok:AE. Each job processes up to 12 items for one target. Configure a single dedicated market per external catalogue and check the provider for processing errors. Refresh expired tokens in Cloudflare.

### Invoices and photo editing

Provide SELLER_JSON with legal name, address, city and country. Set the credentials named EINVOICE_ENDPOINT and EINVOICE_TOKEN for a trusted HTTPS integration service. It must accept bearer-authenticated POST requests with the icm-invoice-v1 payload, UBL draft and order ID idempotency key, and return JSON containing reference and status. Invoice data includes buyer details. Country-specific validation, signatures, filing and clearance remain with the authorized service provider. Do not rely on a draft as proof of acceptance.

AI background removal uses a sandboxed browser frame, Transformers.js 3.7.2 from jsDelivr and the quantized onnx-community/ISNet-ONNX model from Hugging Face. Review the model license and allow the model and runtime downloads. Large images may need more memory. Save a copy after reviewing edges. The solid-color tool remains available offline.

## Optional shipping add-ons

Start with Orders → Delivery details → Manual tracking. Enter carrier, tracking number and an optional HTTPS link, then save. Manual shipping needs no third-party credentials. The existing order status controls, stock logic and tracking data stay available regardless of provider selection.

Integrations → Shipping add-ons lists registered packages. Install Shippo, save the sender address and token, then choose Verify & enable. Installation or saving alone does not contact a courier. Activation checks read access and does not purchase a label. Wait for KV propagation if the saved credentials are temporarily unavailable. Enabled providers can request rates and buy labels only through explicit actions. Disable stops new courier calls, including scheduled tracking. Uninstall removes the store's saved connection and keeps existing orders. Revoke tokens separately with the provider. Cloudflare secrets, if present, stay under the operator's control.

The provider contract is defined in addons/registry.mjs. Register a trusted module with an ID, display name, credential fields, validation, verification, action handler and optional poll function. Register its order panel in react/app/Shipping.tsx. The server checks activation before dispatching an action or polling. A missing provider or unavailable vault selects manual tracking.

Owners can configure the other integrations using Set up credentials. Private values are stored encrypted in ICM_VAULT. Only an opaque reference and connection state are stored in Neon, stripped from catalogue API responses and recovery exports. Keep a secure copy of the underlying credentials. Removing an in-app credential set restores the environment defaults if present. Configuration is not proof of provider approval or live operation.
