import {subscription,sw} from '../alerts.mjs'
import {unseal} from '../vault.mjs'
import {editorial} from '../editorial.mjs'
import {publishing} from '../publishing.mjs'
import {external} from '../access.mjs'
import wholesale from './wholesale.html'
import {receipt,service} from '../desk.mjs'
import receiptPage from './receipt.html'
import {serviceEnv} from '../addons/registry.mjs'
import cutout from './cutout.html'
import {integration,flags} from '../integrations.mjs'
import {sitemap} from '../advanced.mjs'
import demoAssets from './demo-assets.mjs'
import {session} from '../sessions.mjs'
import {handle} from '../worker.mjs'
import {neon} from '@neondatabase/serverless'
import assets from 'react-assets'
import shop from './shop.html'
import {storefront,publicItems} from './catalog.mjs'
import {orders,settings} from '../commerce.mjs'
import {markets,digits} from '../shared.mjs'
const headers={'Content-Type':'text/html;charset=UTF-8','Cache-Control':'no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; img-src 'self' https: data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}
function feed(url,items){
 const m=url.searchParams.get('market')
 if(!Object.hasOwn(markets,m))return new Response('Select a market',{status:400})
 const cost=x=>x.toFixed(digits(m))+' '+markets[m]
 const csv=v=>'"'+String(v??'').replace(/^[=+@\t\r-]/,"'$&").replaceAll('"','""')+'"'
 const tiktok=url.pathname.endsWith('/tiktok.csv')
 const columns=[tiktok?'sku_id':'id','item_group_id','title','description','link','image_link','availability','price','sale_price','condition','brand']
 const lines=publicItems(items,m,false).map(p=>[p.sku,p.family,p.title,p.description||p.title,url.origin+'/products/'+p.handle+'?market='+m,p.images[0].replace(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]+).*$/,'https://drive.google.com/thumbnail?id=$1&sz=w1000'),p.stock?'in stock':'out of stock',cost(p.price),p.sale?cost(p.sale):'','new',p.brand])
 return new Response([columns,...lines].map(row=>row.map(csv).join(',')).join('\r\n'),{headers:{'Content-Type':'text/csv;charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'public,max-age=60'}})
}
export default {async fetch(request,env){
 const url=new URL(request.url),{pathname}=url
 if(pathname==='/store-alerts.js')return new Response(sw,{headers:{'Content-Type':'application/javascript','Cache-Control':'no-cache'}})
 if(pathname==='/api/drive-return'){
 const target=new URL('/admin',url.origin)
 target.hash=new URLSearchParams({driveCode:url.searchParams.get('code')||'denied',state:url.searchParams.get('state')||''}).toString()
 return new Response('<!doctype html><meta name="referrer" content="no-referrer"><script>location.replace('+JSON.stringify(target.href)+')</script>',{headers})
 }
 if(pathname==='/store-icon'){
 const icon=shop.match(/rel=icon href="data:image\/webp;base64,([^"]+)/)[1]
 return new Response(Uint8Array.from(atob(icon),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/webp','Cache-Control':'public,max-age=86400'}})
 }
 if(Object.hasOwn(demoAssets,pathname))return new Response(Uint8Array.from(atob(demoAssets[pathname]),x=>x.charCodeAt(0)),{headers:{'Content-Type':'image/webp','Cache-Control':'public,max-age=604800','X-Robots-Tag':'noindex'}})
 if(pathname.startsWith('/flags/')&&Object.hasOwn(assets,pathname))return new Response(assets[pathname],{headers:{'Content-Type':'image/svg+xml','Cache-Control':'public,max-age=604800','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'"}})
 if(pathname==='/admin/cutout.html')return new Response(cutout,{headers:{'Content-Type':'text/html','Content-Security-Policy':"sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net blob:; connect-src https://cdn.jsdelivr.net https://huggingface.co https://*.huggingface.co https://*.hf.co blob:; img-src blob: data:; worker-src blob:; frame-ancestors 'self'"}})
 if(pathname==='/admin'||pathname.startsWith('/admin/')){
 const path=['/admin','/admin/'].includes(pathname)?'/admin/index.html':pathname
 if(!Object.hasOwn(assets,path))return new Response(null,{status:404})
 const type=path.endsWith('.js')?'application/javascript':path.endsWith('.css')?'text/css':path.endsWith('.json')?'application/json':'text/html'
 return new Response(assets[path],{headers:{...headers,'Content-Type':type+';charset=utf-8','X-Robots-Tag':'noindex','Content-Security-Policy':"default-src 'self'; img-src 'self' https: data:; script-src 'self' 'unsafe-inline' https://accounts.google.com; style-src 'self' 'unsafe-inline' https://accounts.google.com; connect-src 'self' https://accounts.google.com https://www.googleapis.com; frame-src 'self' https://accounts.google.com; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}})
 }
 try{
 const sql=neon(env.DATABASE_URL)
 if(pathname.startsWith('/api/alerts/'))return subscription(request,env,sql)
 if(pathname==='/wholesale')return new Response(wholesale,{headers})
 if(pathname==='/api/wholesale'||pathname==='/api/partner')return await external(request,sql,env,pathname==='/api/partner'?'apps':'accounts')
 if(pathname==='/receipt')return new Response(receiptPage,{headers})
 if(pathname==='/api/service')return service(request,env,sql)
 if(pathname.startsWith('/api/integrations/'))return await integration(request,env,sql)
 if(pathname==='/api/session')return await session(request,env,sql)
 if(['/api/grant','/api/launcher','/api/desk','/api/deskQuote','/api/manual','/api/catalog','/api/orders','/api/team','/api/drive'].includes(pathname))return await handle(request,env,sql)
 if(['/api/quote','/api/checkout'].includes(pathname)){
 if(request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.startsWith('application/json'))return Response.json({},{status:403})
 const response=await orders(request,sql,pathname.slice(5),env)
 if(pathname!=='/api/checkout'||!response.ok)return response
 const d=await response.json()
 return Response.json({...d,receipt:await receipt(env,d.id)},{headers:{'Cache-Control':'no-store'}})
 }
 const isFeed=/^\/feeds\/(meta|google|tiktok)\.csv$/.test(pathname)
 if(pathname==='/robots.txt')return new Response('User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: '+url.origin+'/sitemap.xml')
 if(/^\/[a-z0-9-]+(?:\/[^/]+)?\/?$/.test(pathname)||pathname==='/sitemap.xml'||pathname==='/'||pathname.startsWith('/products/')||pathname.startsWith('/pages/')||isFeed){
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405})
 const [d]=await sql`SELECT items,config FROM icm_catalog WHERE id=1`
 if(pathname==='/sitemap.xml')return new Response(request.method==='HEAD'?null:sitemap(url,d.items,settings(d.config)),{headers:{'Content-Type':'application/xml;charset=utf-8'}})
 const pub=publishing(d.config?.publishing)
 if(!isFeed&&pathname!=='/'){
 const [,base,...tail]=pathname.split('/')
 if(!Object.values(pub.paths).includes(base)&&!['products','pages','blog'].includes(base))return new Response('Not found',{status:404})
 const to={products:pub.paths.product,pages:pub.paths.page,blog:pub.paths.post}[base]
 if(typeof to==='string'&&to!==base){url.pathname='/'+to+(tail.length?'/'+tail.join('/'):'');return Response.redirect(url.href,301)}
 const html=editorial(url,d.config,pub)
 if(html)return new Response(request.method==='HEAD'?null:html,{headers})
 if(base===pub.paths.post||!tail[0])return new Response('Not found',{status:404})
 url.pathname=(base===pub.paths.product?'/products/':'/pages/')+tail.join('/')
 }
 if(url.pathname.startsWith('/products/')){
 const key=url.pathname.slice(10)
 const p=d.items.find(r=>r.status==='Active'&&(r.sku===key||r.aliases?.includes(key)))
 if(p&&(p.handle||p.sku)!==key){url.pathname='/'+pub.paths.product+'/'+encodeURIComponent(p.handle||p.sku);return Response.redirect(url.href,301)}
 }
 if(isFeed)return d.config?.activeMarkets&&!d.config.activeMarkets.includes(url.searchParams.get('market'))?new Response('Inactive market',{status:404}):feed(url,d.items)
 const pref=(request.headers.get('cookie')||'').match(/(?:^|; *)icm_pref=([A-Z]{2})-([a-zA-Z0-9-]{2,35})(?:;|$)/)
 if(pref){if(!url.searchParams.has('market'))url.searchParams.set('market',pref[1]);if(!url.searchParams.has('lang'))url.searchParams.set('lang',pref[2])}
 if(!d.config?._connections?.analytics?.enabled&&d.config?.business)d.config.business.pixels={}
 const result=storefront(url,d.items,shop,{...settings(d.config),pushKey:pub.alerts&&env.ICM_VAULT?(await unseal(env,'webpush/key'))?.public:null,services:flags(await serviceEnv(sql,env,d.config))})
 const responseHeaders={...headers}
 responseHeaders['Content-Security-Policy']+="; worker-src 'self'"
 if(Object.values(d.config?.business?.pixels||{}).some(Boolean)){
 responseHeaders['Content-Security-Policy']=headers['Content-Security-Policy'].replace("script-src 'unsafe-inline'","script-src 'unsafe-inline' https://www.googletagmanager.com https://connect.facebook.net https://analytics.tiktok.com").replace("connect-src 'self'","connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.facebook.com https://connect.facebook.net https://analytics.tiktok.com https://business-api.tiktok.com")
 }
 return new Response(request.method==='HEAD'?null:result.body,{headers:responseHeaders,status:result.status})
 }
 return new Response('Not found',{status:404})
 }catch{return Response.json({error:'Store temporarily unavailable.'},{status:503})}
}}
