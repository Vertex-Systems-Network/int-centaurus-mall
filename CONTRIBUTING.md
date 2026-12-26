# ICM catalogue admin

The Pages project is intcentauriusmall. The root and /admin serve the catalogue login. This release contains no storefront, buyer data or public product feed.

Use Node 24. Install with npm ci, run npm test, then npm run build. The Pages advanced-mode Worker is dist/_worker.js. Deploy only to a project with server-side DATABASE_URL and ADMIN_KEY secrets. Never store these in client assets or Git. Set an independent random key with 32 bytes of entropy or more. Rotate by replacing the Pages secret and redeploying. Preview environments should use a separate test database and key. No automatic deployment is configured.

Initialize an empty Neon database using schema.sql. The API reads a single versioned JSONB catalogue. A stale save returns HTTP 409. Back up before replacing records. The local tests run against temporary PGlite. The HTML in live/index.html includes an inline validation copy for quick feedback. Keep it aligned with shared.mjs, which is authoritative on the server.

Create one SKU per product variant. Quantities are independent per country. Archive discontinued variants. Active status does not publish a product. Import JSON backups via Backup, choosing Merge for new SKUs. Export CSV is intended for spreadsheet review. Drive URLs are references only.

## Catalogue v2

Each SKU can include a family code (default SKU), up to seven additional HTTPS gallery URLs and up to 30 collection names. Add variant copies product metadata and pricing, resets stock and status, and keeps the family. A collection is derived from SKU membership and cannot be empty. Stock edits stay staged across filters until Save stock. Dashboard counts exclude archived and draft stock. Backups remain version 1 with optional fields.

## Storefront

The public home route and /products/{SKU} select a market via market=AE, SA, KW, OM, BH or QA and language via lang=en or ar. Only Active SKUs with a matching price and primary image appear. Use Draft for private items. The Featured checkbox prioritizes an in-stock SKU on the home page. SEO title and description apply to English product pages. The server projects only public product fields. Stock is informational. The local bag does not reserve units or process orders. The admin is now at /admin only.
