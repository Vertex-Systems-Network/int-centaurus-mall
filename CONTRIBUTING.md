# Store platform · React 19 + Neon + Cloudflare Pages

Each merchant owns a separate deployment and database. The admin is at /admin. There is no shared tenant service or built-in ad account access.

## New owner setup
1. Download this branch or clone it. Install Node 24, run `npm ci`, then `npm ci --prefix react`, then `npm run check`. The latter runs local PGlite tests and generates the storefront Worker including the React SPA.
2. Create a dedicated empty Neon database. Keep its URL and a unique random admin key (at least 32 characters, ideally 64 random hex digits from a password manager) private. Create an ignored .env.local file in the project root with these variables, one per line.

       DATABASE_URL="your own Neon Postgres connection URL"
       ADMIN_KEY="your own private key"

3. Use `npx wrangler login` in your own Cloudflare account. If there are multiple accounts set CLOUDFLARE_ACCOUNT_ID in .env.local. Run `npm run setup -- --check` to preview the local input checks. Run `npm run setup` to select your unique Pages project slug, store name and market. Verify the account before entering the slug to confirm. The command creates the Pages project, initializes schema.sql, writes the two server secrets and deploys dist. Only for your own interrupted setup, use `npm run setup -- --resume` with the same slug, database and key. Resume overwrites secrets. Never point it at someone else's project. Keep .env.local private and out of backups shared with others.
4. At /admin enter the key. Settings controls store identity, logo images, default market and policies. Save first. Markets enables COD separately by country. No fees are assumed and COD starts off. Only enable after validating your tax, privacy, fulfilment and courier setup. Add bot mitigation and rate limits for /api/checkout and /api/quote before a public sales campaign. The owner key is single-user, with no staff roles. Do not give it to buyers. Rotate it via Pages secrets and redeploy. Use a separate staging database if setting up previews.
5. Updates to your own installation use npm run check, review schema.sql for additive migrations, then npx wrangler pages deploy dist --project-name YOUR_PROJECT --branch main. Do not run initial setup again. Do not publish old static admin files. The React source of truth is react/app. Its build is embedded by pack.mjs. Automatic deployment is not configured.

## Channels
Set social profile links in Channels. Per-market CSV feeds expose Active items at /feeds/meta.csv, /feeds/google.csv and /feeds/tiktok.csv with ?market=AE (replace AE for other countries). Submit a feed URL in each eligible account and review platform diagnostics before advertising. These are exports only. No ad budget, account creation, native shop activation, tracking or order sync occurs. Use stable public HTTPS photos for feeds. Drive previews depend on Google permissions and availability.

For Google Drive, enable Drive API in your own Google Cloud project. Configure the consent screen, authorized users and a Web OAuth client. Register the exact HTTPS origin shown in Channels. Save the public client ID only, then Connect Google Drive. The short-lived token is held in browser memory. Uploading a JPG, PNG or WebP up to 5 MB from the product editor prompts before uploading to My Drive and making that single photo viewable by link. Existing image URLs can also be pasted. Reconnect after expiry. Removing a link does not delete the underlying file.

## Commerce
Products share a family across sizes/colours. Each SKU has independent prices and quantities for each market. Draft or Archived items stay private. Bulk status, search, staged inventory edits, CSV export, JSON import and backups apply to the catalogue only. Back up the Neon database separately for orders and configuration. This starter keeps catalogue data in one revision-controlled snapshot limited to 2,000 SKUs and about two million serialized characters. Do not rename or remove a SKU with open orders. Archive it instead. Orders store contact details in the owner's Neon database. Restrict access, manage retention, and never commit data exports. Checkout reserves stock immediately. Cancellation or return restores stock once. The owner manually confirms orders, dispatches goods and records delivery. There is no payment capture or automatic courier integration. Discounts support one market-specific fixed, percentage or free-shipping code per order. Customer summaries cover the current page of 100 orders.

## Sessions and language
Apply the icm_sessions additions in schema.sql when updating an existing store. Signing in issues a Secure, HttpOnly, SameSite=Strict cookie for seven days. Use HTTPS. Signing out revokes the current session and rotating ADMIN_KEY invalidates prior sessions. If you use a shared computer, sign out before leaving. Unsaved work does not survive a refresh. Storefront and admin locale preferences are independent. Each market displays its own saved prices and bag, without foreign exchange conversion. Flag artwork is provided by flag-icons under FLAGS-LICENSE.txt.

The console remembers the last section in the current tab. Storefront language and market choices use a first-party cookie. Explicit market and lang query parameters override that preference. The EN and AR buttons use the UK and Saudi flags as visual language labels. They do not change delivery country. The user interface supports RTL, but product translations remain merchant-provided.

## React admin and migrations

Build with Node 24 using `npm ci`, `npm ci --prefix react` and `npm run check`. The admin runs in React with MobX and Radix UI. The Pages worker serves the bundled app at /admin. Before upgrading an existing installation, run the additive statements in schema.sql. Existing sessions keep their owner access.

Team creates random, one-time staff keys. Viewer and Fulfillment roles have access to order and customer data. Fulfillment also handles delivery and returns. Disable a staff member to invalidate sessions. Only the owner records manual refunds, manages the catalogue and views recent activity. A refund entry does not initiate a transfer.

The active Drive grant is encrypted for the signed-in session and restored until expiry. Existing pre-upgrade tabs need a fresh authorization. Disconnect revokes Google access. Sign-out deletes the local session. No offline refresh token is requested.

Marketing links track the last campaign in the browser tab when supported. The campaign must be enabled for that market at checkout. Advertising and messaging platforms are not contacted. A valid manual code replaces the best eligible automatic discount.

Before staff tables are installed the owner can continue to sign in. Team is unavailable on that schema. The Drive session then uses an encrypted HttpOnly cookie bound to the current admin session instead of a database field. A new Google authorization may be needed after enabling the tables.
