import {currencies} from '../locale.mjs'
import {markets} from '../shared.mjs'
export function publicItems(rows,market,ar){
 if(!Object.hasOwn(markets,market))return []
 return rows.filter(p=>p.status==='Active'&&p.prices[market]&&p.image).map(p=>{
 const {price,sale,stock}=p.prices[market]
 return {sku:p.sku,family:p.family||p.sku,title:ar&&p.arabic||p.title,description:ar&&p.arDescription||p.description,variant:p.variant,brand:p.brand,category:p.category,collections:p.collections||[],images:[p.image,...(p.gallery||[])],featured:!!p.featured,price,sale,stock}
 }).sort((a,b)=>Number(b.featured)-Number(a.featured))
}
const escape=x=>String(x).replace(/[&<>"']/g,v=>'&#'+v.charCodeAt(0)+';')
export function storefront(url,rows,template,cfg={}){
 const {name="My store",logo,mark,accent,headline,arabicHeadline,email,privacy,returns,shippingPolicy,facebook,instagram,tiktok,youtube}=cfg
 const ar=url.searchParams.get('lang')==='ar', requested=url.searchParams.get('market')
 const market=Object.hasOwn(markets,requested)?requested:cfg.defaultMarket||'AE'
 const items=publicItems(rows,market,ar),sku=url.pathname.startsWith('/products/')?url.pathname.slice(10):null
 const item=items.find(p=>p.sku===sku),meta=item&&rows.find(r=>r.sku===sku)
 const title=item?(!ar&&meta.seoTitle||item.title+' · '+name):name
 const description=item?(!ar&&meta.seoDescription||item.description.slice(0,180)||item.title):ar?'اكتشف مجموعاتنا في دول الخليج':'Explore '+name+' across the Gulf.'
 const data={currencies,items,market,ar,sku,brandInfo:{name,logo,mark,accent,headline,arabicHeadline,email,privacy,returns,shippingPolicy,facebook,instagram,tiktok,youtube},fee:cfg.shipping?.[market]??null}
 const parts={TITLE:escape(title),DESCRIPTION:escape(description),LANG:ar?'ar':'en',DIR:ar?'rtl':'ltr',DATA:JSON.stringify(data).replaceAll('<','\\u003c'),ROBOTS:!items.length||sku!==null&&!item?'noindex':'index,follow',PREVIEW:item?'<meta property="og:image" content="'+escape(item.images[0])+'">':''}
 return {body:template.replace(/@@(\w+)@@/g,(_,k)=>parts[k]),status:sku!==null&&!item?404:200}
}
