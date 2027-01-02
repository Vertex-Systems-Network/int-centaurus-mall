import {markets,digits} from './shared.mjs'
import {move} from './advanced.mjs'
export function deliveryConfig(a=[]){
 if(!Array.isArray(a)||a.length>150)throw Error('Check delivery rules')
 return a.map(r=>{
 const market=r.market,city=String(r.city||'').trim(),sku=String(r.sku||'').trim()
 if(!Object.hasOwn(markets,market)||city.length>90||sku.length>64||![r.fee,r.minWeight,r.maxWeight,r.limit].every(n=>Number.isFinite(n)&&n>=0&&n<=9999999)||r.maxWeight&&r.maxWeight<r.minWeight||+r.fee.toFixed(digits(market))!==r.fee)throw Error('Check delivery fees and weight ranges')
 return {market,city,sku,fee:r.fee,minWeight:r.minWeight,maxWeight:r.maxWeight,limit:r.limit,block:!!r.block}
 })
}
export function delivery(cfg,input,rows,lines){
 const market=input.market,city=String(input.buyer?.city||'').trim().toLowerCase()
 const weight=lines.reduce((n,l)=>n+l.n*(rows.find(x=>x.sku===l.sku)?.grams||0),0)
 return cfg.deliveryRules?.find(r=>r.market===market&&(!r.city||r.city.toLowerCase()===city)&&(!r.sku||lines.some(l=>l.sku===r.sku))&&weight>=r.minWeight&&(!r.maxWeight||weight<=r.maxWeight))
}
export function adjustInventory(p,action,n,reason){
 const held=p.reserved||0,broken=p.damaged||0
 if(!Number.isInteger(n)||n<0||(!n&&action!=='Recount')||!reason.trim()||!(action==='Recount'||['Reserve','Release','Damaged','Restore'].includes(action)))throw Error('Check quantity and reason')
 const delta=action==='Recount'?n-p.stock:['Reserve','Damaged'].includes(action)?-n:n
 if(p.stock+delta<0||p.stock+delta>9999999||action==='Release'&&n>held||action==='Restore'&&n>broken)throw Error('Not enough units')
 if(['Reserve','Release'].includes(action))p.reserved=held-delta
 if(['Damaged','Restore'].includes(action))p.damaged=broken-delta
 move(p,delta,action+' · '+reason.slice(0,115))
}
export async function scheduledRelease(sql,env){
 const [r]=await sql`SELECT items,config->'publishing' AS pub,rev FROM icm_catalog WHERE id=1`
 if(!r)return
 let changed=false,later=false
 for(const row of [...r.items,...r.pub?.docs||[]]){
 if(row.group&&r.pub?.languages&&!r.pub.languages.includes(row.lang))continue
 if(!row.publishAt||row.status!=='Draft')continue
 if(Date.parse(row.publishAt)>Date.now()){later=true;continue}
 if(row.sku&&!row.group&&(!row.image||!Object.keys(row.prices||{}).length))continue
 row.status=row.group?'Published':'Active';delete row.publishAt;changed=true
 }
 if(later)await env.ICM_VAULT.put('frequent','scheduled',{expirationTtl:172800})
 if(changed)await sql`UPDATE icm_catalog SET items=${JSON.stringify(r.items)}::jsonb,config=CASE WHEN ${!!r.pub} THEN jsonb_set(config,'{publishing}',${JSON.stringify(r.pub||{})}::jsonb) ELSE config END,rev=rev+1,updated_at=now() WHERE id=1 AND rev=${r.rev}`
}
