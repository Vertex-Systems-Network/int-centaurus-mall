import {markets} from './world.mjs'
const text=(s,n)=>typeof s==='string'&&s.length<=n
const list=(xs,n)=>Array.isArray(xs)&&xs.length<=n
export function checkExtra(p,paths){
 for(const key of ['kind','barcode','handle'])if(!text(p[key]??'',90))throw Error('Check '+key)
 if(!list(p.aliases??[],20)||!list(p.attributes??[],24))throw Error('Limit 20 previous links and 24 fields')
 for(const key of new Set([p.sku,p.handle,...p.aliases||[]].filter(Boolean))){
 if(key!==p.sku&&(!text(key,90)||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(key)))throw Error('Use lowercase words separated by dashes for product links')
 if(paths.has(key))throw Error('Product link already reserved · '+key)
 paths.add(key)
 }
 const names=new Set()
 for(const {name,value} of p.attributes||[]){
 if(!text(name,60)||!name.trim()||!text(value,300)||!value.trim()||names.has(name.trim().toLowerCase()))throw Error('Use unique field names and enter values')
 names.add(name.trim().toLowerCase())
 }
 for(const a of Object.values(p.prices||{})){
 if(a.cost!=null&&(!Number.isFinite(a.cost)||a.cost<0||a.cost>=1e9))throw Error('Invalid unit cost')
 const bins=a.locations||[]
 if(!list(a.transit??[],50)||(a.transit||[]).some(t=>!text(t.id,50)||!text(t.from,60)||!text(t.tracking,70)||!bins.some(b=>b.name===t.to)||!Number.isInteger(t.units)||t.units<=0||t.units>9999999))throw Error('Keep transfer destinations until receipt')
 if(!list(bins,25)||bins.some(b=>!text(b.name,60)||!b.name.trim()||!Number.isSafeInteger(b.qty)||b.qty<0)||new Set(bins.map(b=>b.name.trim().toLowerCase())).size!==bins.length||allocated(a)>a.stock)throw Error('Locations must be unique and fit within market stock')
 if(!list(a.movements||[],40)||(a.movements||[]).some(m=>!text(m.reason,150)||!Number.isInteger(m.change)||!Number.isInteger(m.balance)||!text(m.at,32)))throw Error('Invalid stock history')
 }
}
export function advancedConfig(a){
 const rules=a.rules??[],profiles=a.profiles??[]
 const invalid=r=>!['brand','kind','category','tags','title','stock','price','attribute'].includes(r.field)||r.field==='attribute'&&(!text(r.key,60)||!r.key.trim())||!['is','contains','above','below'].includes(r.op)||!text(r.value,120)||!r.value.trim()||(['stock','price'].includes(r.field)?!['above','below'].includes(r.op)||!Number.isFinite(+r.value):!['is','contains'].includes(r.op))
 if(!list(rules,60)||new Set(rules.map(r=>r.name.trim().toLowerCase())).size!==rules.length||rules.some(r=>!text(r.name,70)||!r.name.trim()||r.name.includes(',')||!list(r.more??[],9)||![undefined,'All','Any'].includes(r.mode)||[r,...r.more||[]].some(invalid)))throw Error('Check automatic collection rules')
 if(!list(profiles,2000)||profiles.some(p=>!text(p.email,300)||!p.email.includes('@')||!text(p.note,1000)||!text(p.labels,200)))throw Error('Invalid customer profile')
 if(new Set(profiles.map(p=>p.email.trim().toLowerCase())).size!==profiles.length)throw Error('A customer with this email already exists.')
 const emails=new Set(profiles.map(p=>p.email.trim().toLowerCase()))
 for(const p of profiles){
 if(!list(p.linked||[],30))throw Error('Check merged profiles')
 for(const email of p.linked||[]){
 if(!text(email,300)||!email.includes('@')||emails.has(email.toLowerCase()))throw Error('Email already linked')
 emails.add(email.toLowerCase())
 }
 }
 for(const p of profiles)if(p.name!==undefined){
 if(!list(p.addresses??[],5)||p.addresses?.some(a=>!a||!['address','city'].every(k=>text(a[k],300)&&a[k].trim())))throw Error('Check additional addresses')
 if(!['name','address','city','phone','company'].every(k=>text(p[k]??'',300))||!p.name.trim()||!/^\S+@\S+\.\S+$/.test(p.email)||!Object.hasOwn(markets,p.market)||p.phone&&!/^\+?[0-9 -]{7,21}$/.test(p.phone))throw Error('Check customer name, email, market and phone.')
 }
 const days=a.followDays??30
 if(!Number.isInteger(days)||days<1||days>730)throw Error('Choose 1–730 days')
 return {rules,profiles,followDays:days}
}
export function matches(p,r,m){
 return [r,...r.more||[]][r.mode==='Any'?'some':'every'](condition=>test(p,condition,m))
}
function test(p,r,m){
 if(['stock','price'].includes(r.field)){
 const price=p.prices[m]
 if(!price)return false
 const n=r.field==='price'?price.sale??price.price:price.stock
 return r.op==='above'?n>+r.value:n<+r.value
 }
 const val=r.value.trim().toLowerCase()
 return [r.field==='attribute'?p.attributes?.find(a=>a.name.toLowerCase()===r.key.trim().toLowerCase())?.value||'':p[r.field]||''].flat().some(s=>r.op==='is'?s.toLowerCase()===val:s.toLowerCase().includes(val))
}
export const allocated=p=>(p.locations||[]).reduce((n,b)=>n+b.qty,0)
export function move(p,change,reason){
 p.stock+=change
 let shortage=allocated(p)-p.stock
 for(const b of p.locations||[]){
 if(shortage<=0)break
 const take=Math.min(shortage,b.qty)
 b.qty-=take;shortage-=take
 }
 p.movements=[{change,balance:p.stock,reason,at:new Date().toISOString()},...p.movements||[]].slice(0,40)
}
export function reconcile(next,previous){
 const map=new Map(previous.map(p=>[p.sku,p]))
 const remaining=new Map(next.map(p=>[p.sku,p]))
 for(const p of previous)for(const [m,a] of Object.entries(p.prices))if(a.transit?.length&&!remaining.get(p.sku)?.prices[m])throw Error('Receive pending transfers before removing a SKU or market.')
 for(const p of next){
 const old=map.get(p.sku)
 if(old?.handle&&old.handle!==p.handle)p.aliases=[...new Set([...(p.aliases||[]),old.handle])].filter(v=>v!==p.handle)
 for(const [m,a] of Object.entries(p.prices)){
 const before=old?.prices[m]
 const diff=a.stock-(before?.stock||0)
 if(!diff&&JSON.stringify(a.locations||[])===JSON.stringify(before?.locations||[]))continue
 a.stock-=diff
 const transfer=a.transfer;delete a.transfer
 move(a,diff,transfer|| (diff?'Admin adjustment':'Allocation · '+(a.locations||[]).map(b=>b.name+' '+b.qty).join(', ').slice(0,120)))
 }
 }
 return next
}
export function sitemap(url,rows,cfg){
 const links=[url.origin+'/'],pub=cfg.publishing
 for(const d of pub?.docs||[])if(d.kind!=='product'&&d.status==='Published'&&pub.languages.includes(d.lang))links.push(url.origin+'/'+pub.paths[d.kind]+'/'+d.slug+'?lang='+d.lang)
 for(const p of rows)if(p.status==='Active')for(const m of cfg.activeMarkets)if(p.prices[m]&&(cfg.theme?.features?.showSold!==false||p.prices[m].stock))for(const lang of pub?.languages||['en','ar'])links.push(url.origin+'/'+(pub?.paths.product||'products')+'/'+encodeURIComponent(p.handle||p.sku)+'?market='+m+'&amp;lang='+lang)
 return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+links.map(x=>'<url><loc>'+x+'</loc></url>').join('')+'</urlset>'
}
