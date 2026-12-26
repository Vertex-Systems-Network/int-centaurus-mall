<script setup lang="ts">
defineProps<{ar:boolean,origin:string}>()
</script>
<template>
<section class="box guide"><h2>{{ar?'دليل إعداد الخدمات':'API setup guide'}}</h2>
<details open><summary>Google Drive · {{ar?'الصور':'Images'}}</summary>
<ol v-if="!ar"><li>Open <a href="https://console.cloud.google.com/apis/library/drive.googleapis.com" target="_blank" rel="noreferrer">Google Cloud</a>, select a project and enable Google Drive API.</li>
<li>In Google Auth Platform set up Branding and Audience. For testing, add your Google account as a test user. Under Data Access add the drive.file scope.</li>
<li>Clients → Create client → Web application. Add <code>{{origin}}</code> to Authorized JavaScript origins. Use only the origin, without /admin. Add any custom domain separately.</li>
<li>Paste the client ID in Settings → Channels and save changes. Never paste the client secret. Connect Google Drive, select your account and allow access.</li>
<li>Media → Choose files or drop images. Confirm link sharing, wait for the preview and select Use image in the product picker. Product images also require Save product. The picker lists saved links, not your entire Drive.</li>
<li>If blocked, check the exact origin, test account, popup permissions and Drive sharing policy. Reconnect after a token expires. Removing a link here does not delete the file or revoke its Drive permissions.</li></ol>
<ol v-else><li>فعّل Google Drive API في مشروع Google Cloud. اضبط Branding و Audience وأضف حساب الاختبار ونطاق drive.file.</li><li>أنشئ عميل Web application وأضف <code>{{origin}}</code> ضمن Authorized JavaScript origins بدون مسار.</li><li>احفظ معرّف العميل فقط دون السر ثم اربط الحساب. اسمح بالنوافذ المنبثقة.</li><li>من الوسائط ارفع الصورة ووافق على المشاركة بالرابط ثم اختر الصورة واحفظ. لإلغاء المشاركة استخدم Drive.</li></ol></details>
<details><summary>ExchangeRate-API · {{ar?'العملات':'Currency'}}</summary>
<p>{{ar?'لا يحتاج مفتاحًا. اختر العملات والسعر الافتراضي في الأسواق واحفظ. حوّل السعر داخل المنتج ثم احفظه.':'No account or key. Markets → select currencies and a default → Save changes. Products → Edit → Convert regular price → choose source → Apply → Save product. Switching currencies never rewrites prices.'}}</p>
<p>{{ar?'التحديث يومي. استخدم الإدخال اليدوي عند تعذر التحديث.':'The server requests USD rates from open.er-api.com/v6/latest/USD. Cross rates use target divided by source. Daily updates, rate limits apply. Check the timestamp. If unavailable, use manual prices.'}}</p><a href="https://www.exchangerate-api.com/docs/free" target="_blank" rel="noreferrer">Rates By Exchange Rate API ↗</a></details>
<details><summary>Neon + Cloudflare Pages</summary><p>{{ar?'لنسخة جديدة فقط. لا تستخدم قاعدة المتجر الحالي.':'For a separate new store only. Existing stores do not need a second setup.'}}</p>
<ol><li>{{ar?'أنشئ قاعدة Neon فارغة وانسخ رابط الاتصال.':'Create a dedicated empty Neon project. Use Connect to copy the PostgreSQL URL with TLS enabled.'}}</li>
<li>{{ar?'احفظ القيم التالية محليًا في':'In the repository root set these private values in'}} <code>.env.local</code> · DATABASE_URL, ADMIN_KEY (32+ random characters), PAGES_PROJECT, STORE_NAME, DEFAULT_MARKET (AE/SA/KW/BH/QA/OM). {{ar?'لا ترفع الملف.':'Never commit this file.'}}</li>
<li>Node 24 · <code>npm ci</code> → <code>npm --prefix console ci</code> → <code>npm run check</code> → <code>npx wrangler login</code> → <code>npm run setup -- --check</code> → <code>npm run setup</code>.</li>
<li>{{ar?'تأكد من اسم المشروع والحساب قبل التأكيد.':'Verify the Cloudflare account and new project slug before confirming. Setup creates tables, sets server secrets and deploys. Visit /admin and sign in using ADMIN_KEY. Check Pages secrets and Neon connectivity if requests return 503.'}}</li></ol></details>
<details><summary>Meta · Google · TikTok</summary><p>{{ar?'اختر السوق وانسخ رابط CSV المناسب. افحص الحقول وسياسات البلد قبل النشر.':'Select an active market, download its CSV and check SKU, image, local price and stock. In your channel catalogue choose a scheduled feed or file import, map columns and inspect diagnostics before publishing.'}}</p>
<p>{{ar?'هذه روابط بيانات فقط ولا تربط الحسابات أو الطلبات.':'Feed URLs are public. Platform-specific fields, verification and country eligibility may be required. No ad tokens, shop authorization or order sync are included. Profile links are separate.'}}</p></details>
</section></template>
<style scoped>.guide details{border-top:1px solid #e2e8df;padding:12px 0}.guide summary{cursor:pointer;font-weight:600}.guide li{margin-bottom:8px}.guide code,.guide li{overflow-wrap:anywhere}.guide a{text-decoration:underline;color:var(--g)}</style>
