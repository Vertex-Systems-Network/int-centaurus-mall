import {markets,digits} from './shared.mjs'
const str=(s,n)=>typeof s==='string'&&s.length<=n
const list=(x,n)=>Array.isArray(x)&&x.length<=n
const qty=n=>Number.isSafeInteger(n)&&n>0&&n<1e7
const sum=n=>Number.isFinite(n)&&n>=0&&n<1e9
export function business(a={}){
 const {loyalty=[],suppliers=[],purchases=[],drafts=[],tax={},points=0,invoice='',template='',low=5,permissions=[],pixels={}}=a
 if(!list(suppliers,300)||suppliers.some(s=>!str(s.name,90)||!s.name.trim()||!str(s.contact,250)))throw Error('Check supplier')
 if(!list(purchases,600)||purchases.some(p=>!str(p.id,80)||!str(p.sku,64)||!str(p.supplier,90)||!qty(p.qty)||!sum(p.cost)||!Object.hasOwn(markets,p.market)||!['Ordered','In transit','Received','Cancelled'].includes(p.status)||!str(p.eta,10)||!str(p.tracking,150)))throw Error('Check purchase order')
 if(!list(drafts,100)||drafts.some(d=>!str(d.id,50)||!Object.hasOwn(markets,d.market)||!list(d.lines,60)||d.lines.some(l=>!str(l[0],64)||!qty(l[1]))||!str(d.code,32)||!['email','name','phone','city','address'].every(k=>str(d.buyer[k],300))))throw Error('Check order draft')
 if(!Number.isInteger(points)||points<0||points>1000||!Number.isInteger(low)||low<0||!str(invoice,800)||!str(template,2000))throw Error('Check operations settings')
 for(const [m,t] of Object.entries(tax))if(!Object.hasOwn(markets,m)||!sum(t.rate)||t.rate>100||typeof t.included!=='boolean'||!str(t.number,80))throw Error('Check tax settings')
 if(!list(permissions,300)||permissions.some(p=>!str(p.id,50)||!str(p.name,60)||!list(p.actions,4)||p.actions.some(k=>!['fulfillment','ship','status','address'].includes(k))))throw Error('Check staff permission')
 for(const [key,id] of Object.entries(pixels))if(!['google','meta','tiktok'].includes(key)||!str(id,50)||id&&!/^[A-Za-z0-9_-]+$/.test(id))throw Error('Check tracking ID')
 if(pixels.google&&!/^G-[A-Z0-9]+$/.test(pixels.google)||pixels.meta&&!/^\d+$/.test(pixels.meta)||pixels.tiktok&&!/^[A-Za-z0-9]+$/.test(pixels.tiktok))throw Error('Use G-… for Analytics, a numeric Meta ID and an alphanumeric TikTok ID.')
 if(!list(loyalty,1500)||loyalty.some(x=>!Object.hasOwn(markets,x.market)||!str(x.email,300)||!qty(x.points)||!str(x.code,32)))throw Error('Check points redemptions')
 return {loyalty,suppliers,purchases,drafts,tax,points,invoice,template,low,permissions,pixels}
}
export function taxes(q,cfg){
 const t=cfg.business?.tax?.[q.market]
 if(!t?.rate)return q
 const round=v=>Number(v.toFixed(digits(q.market)))
 const vat=round(q.total*t.rate/(t.included?100+t.rate:100))
 return {...q,vat,vatRate:t.rate,vatIncluded:t.included,taxNumber:t.number,total:t.included?q.total:round(q.total+vat)}
}
export function reward(lines,buy,free){
 const n=lines.reduce((s,l)=>s+l.n,0)
 let remaining=Math.floor(n/(buy+free))*free,total=0
 for(const x of [...lines].sort((a,b)=>a.price-b.price)){
 const units=Math.min(x.n,remaining);remaining-=units;total+=units*x.price
 }
 return total
}
export async function eligible(sql,state,market,id=''){
 const cfg=state.config
 if(!cfg?.deals?.some(d=>(d.limit||d.credit)&&d.market===market))return cfg
 const used=await sql`SELECT part->>'code' AS code,count(*)::int AS n,sum((part->>'amount')::numeric) AS spend FROM icm_orders CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(details->'applied')='array' THEN details->'applied' ELSE jsonb_build_array(jsonb_build_object('code',details->>'code','amount',details->>'discount')) END) part WHERE details->>'market'=${market} AND id::text<>${id} AND status<>'Cancelled' GROUP BY 1`
 return {...cfg,deals:cfg.deals.filter(d=>!d.limit||d.market!==market||(used.find(u=>u.code===d.code)?.n||0)<d.limit).map(d=>!d.credit||d.market!==market?d:{...d,value:Number((d.value-Number(used.find(u=>u.code===d.code)?.spend||0)).toFixed(digits(market)))}).filter(d=>!d.credit||d.value>0)}
}
export function costed(q,items,cfg){
 const lines=q.lines.map(l=>({...l,cost:items.find(p=>p.sku===l.sku)?.prices[q.market]?.cost??null}))
 return {...q,lines,points:Math.floor(Math.max(0,q.total-(q.vat||0)-q.shipping)*(cfg.business?.points||0))}
}
export function purchase(rows,po){
 const a=rows.find(p=>p.sku===po.sku)?.prices[po.market]
 if(!a||po.status==='Received'||po.status==='Cancelled'||a.stock+po.qty>9999999)throw Error('Check SKU, stock and purchase status')
 a.cost=a.stock&&a.cost!=null?Number(((a.stock*a.cost+po.qty*po.cost)/(a.stock+po.qty)).toFixed(5)):po.cost
 a.stock+=po.qty
 po.status='Received'
}
