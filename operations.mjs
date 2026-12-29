import {markets,digits} from './shared.mjs'
const ok=(v,n=80)=>typeof v==='string'&&v.trim()&&v.length<=n
const valid=(v,max=10000000)=>Number.isFinite(v)&&v>0&&v<=max
export function policies(data={}){
 const out={}
 for(const key of ['bundles','accounts','flows','segments','reports','apps']){
 const list=data[key]??[]
 if(!Array.isArray(list)||list.length>100)throw Error('Maximum 100 entries per tool')
 out[key]=list.map(x=>{
 if(!ok(x.name)||!Object.hasOwn(markets,x.market))throw Error('Check name and market')
 const base={name:x.name.trim(),market:x.market,enabled:x.enabled===true}
 if(key==='bundles'){
 if(!Array.isArray(x.parts)||!x.parts.length||x.parts.length>20||new Set(x.parts.map(p=>p.sku)).size!==x.parts.length||x.parts.some(p=>!ok(p.sku,64)||!Number.isInteger(p.units)||!valid(p.units,99))||!valid(x.off))throw Error('Check components and saving')
 return {...base,parts:x.parts.map(({sku,units})=>({sku,units})),off:x.off}
 }
 if(key==='accounts'){
 if(!ok(x.email,254)||!/^\S+@\S+\.\S+$/.test(x.email)||!valid(x.percent,100)||!Number.isSafeInteger(x.units)||!valid(x.units,5940)||!Array.isArray(x.skus)||x.skus.length>500||x.skus.some(s=>!ok(s,64)))throw Error('Check company contact, catalog, discount and minimum quantity')
 return {...base,email:x.email.trim().toLowerCase(),percent:x.percent,units:x.units,skus:x.skus}
 }
 if(key==='flows'){
 if(!['Order created','Cancelled','Delivered','Confirmed','Shipped','Returned'].includes(x.trigger)||!['Total','Units','Risk flags'].includes(x.condition)||!Number.isFinite(x.min)||x.min<0||!['Tag','Review','Task'].includes(x.action)||!ok(x.text,120))throw Error('Check trigger, condition and action')
 const conditions=x.conditions||[],steps=x.steps||[],otherwise=x.otherwise||[]
 if(![conditions,steps,otherwise].every(a=>Array.isArray(a)&&a.length<=8)||conditions.some(c=>!['Total','Risk flags','Units','Discount'].includes(c.condition)||!Number.isFinite(c.min)||c.min<0)||[...steps,...otherwise].some(k=>!['Tag','Review','Task'].includes(k.action)||!ok(k.text,120)))throw Error('Check all workflow steps')
 const clean=({action,text})=>({action,text})
 return {...base,conditions:conditions.map(({condition,min})=>({condition,min})),steps:steps.map(clean),otherwise:otherwise.map(clean),any:x.any===true,trigger:x.trigger,condition:x.condition,min:x.min,action:x.action,text:x.text.trim()}
 }
 if(key==='apps'){
 const link=new URL(x.url)
 if(link.protocol!=='https:'||link.username||link.password||link.search||link.hash||!ok(x.url,500)||!Number.isSafeInteger(x.version)||x.version<1)throw Error('Use an HTTPS app URL without credentials, query or fragment and a positive version')
 const scopes=['inventory.read','sales.read','inventory.write'].filter(k=>x.scopes?.includes(k))
 if(scopes.includes('inventory.write')&&!scopes.includes('inventory.read'))throw Error('Inventory updates need inventory read access')
 return {...base,url:link.href,version:x.version,scopes}
 }
 if(![x.min,x.days,x.orders].every(n=>Number.isFinite(n)&&n>=0&&n<1e9)||!['date','status','city','source','campaign','company'].includes(x.group))throw Error('Check report filters')
 return {...base,min:x.min,days:x.days,orders:x.orders,group:x.group}
 })
 if(new Set(out[key].map(x=>x.market+'|'+x.name.toLowerCase())).size!==list.length)throw Error('Choose unique names per market')
 }
 out.combineShipping=data.combineShipping===true;out.stack=data.stack===true
 return out
}
export function bundleSaving(q,config){
 const counts=new Map()
 for(const x of q.lines)counts.set(x.sku,(counts.get(x.sku)||0)+x.n)
 let best=0,name=''
 for(const b of config.ops?.bundles||[]){
 if(!b.enabled||b.market!==q.market)continue
 const times=Math.min(...b.parts.map(p=>Math.floor((counts.get(p.sku)||0)/p.units)))
 const basis=b.parts.reduce((n,p)=>n+p.units*(q.lines.find(l=>l.sku===p.sku)?.price||0),0)
 const offer=Number((times*Math.min(basis,b.off)).toFixed(digits(q.market)))
 if(offer>best){name=b.name;best=offer}
 }
 return {best,name}
}
export function signals(details,trigger,config){
 const out=[...details.work||[]]
 for(const f of config.ops?.flows||[]){
 const metrics={Discount:details.discount||0,Total:details.total,Units:details.lines.reduce((a,l)=>a+l.n,0),'Risk flags':details.flags?.length||0}
 if(!f.enabled||f.market!==details.market||f.trigger!==trigger)continue
 const pass=[f,...f.conditions||[]][f.any?'some':'every'](c=>metrics[c.condition]>=c.min)
 const steps=pass?[f,...f.steps||[]]:f.otherwise||[]
 for(const step of steps)out.push({action:step.action,text:step.text,trigger,at:new Date().toISOString(),done:false})
 }
 return out
}
export async function screenOrder(sql,buyer,q){
 const [row]=await sql`SELECT count(*)::int AS hits,count(*) FILTER(WHERE status IN ('Cancelled','Returned'))::int AS failures,count(*) FILTER(WHERE created_at>now()-interval '30 minutes')::int AS rapid FROM icm_orders WHERE created_at>=now()-interval '30 days' AND (lower(details#>>'{buyer,email}')=lower(${buyer.email}) OR regexp_replace(details#>>'{buyer,phone}','[^0-9]','','g')=${buyer.phone.replace(/\D/g,'')})`
 return [row.failures>=2&&'Repeated returns or cancellations',row.rapid>=2&&'Three or more orders in 30 minutes',q.lines.some(l=>l.n>=20)&&'Large item quantity'].filter(Boolean)
}
