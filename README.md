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
