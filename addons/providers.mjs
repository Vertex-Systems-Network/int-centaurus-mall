import shippo from './shippo.mjs'
export const shipping=[shippo]
export const requirements={
 analytics:[],visitors:[],
 payments:['STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET'],
 renewal:['DRIVE_OAUTH_SECRET'],
 translate:['TRANSLATE_API_KEY'],
 smtp:['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'SMTP_FROM'],
 twilio:['TWILIO_ACCOUNT_SID','TWILIO_AUTH_TOKEN','TWILIO_SMS_FROM','TWILIO_WA_FROM','TWILIO_WA_TEMPLATE'],
 mail:['RESEND_API_KEY','MAIL_FROM'],
 ...Object.fromEntries(shipping.map(p=>[p.id,p.fields])),
 meta:['META_TOKEN','META_CATALOG_ID','META_VERSION'],
 google:['GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET','GOOGLE_REFRESH_TOKEN','MERCHANT_ID','MERCHANT_SOURCE'],
 tiktok:['TIKTOK_APP_KEY','TIKTOK_APP_SECRET','TIKTOK_ACCESS_TOKEN','TIKTOK_SHOP_CIPHER','TIKTOK_SKUS_JSON'],
 invoice:['EINVOICE_ENDPOINT','EINVOICE_TOKEN','SELLER_JSON'],
 backups:['ICM_VAULT']}
