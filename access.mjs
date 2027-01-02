import {equal,sign} from './vault.mjs'
import {receipt} from './desk.mjs'
import {publicItems} from './live/catalog.mjs'
import {orders} from './commerce.mjs'
import {markets} from './shared.mjs'
import {move} from './advanced.mjs'
import {log} from './sessions.mjs'
const reply=(d,s=200)=>Response.json(d,{status:s,headers:{'Cache-Control':'private,no-store'}})
const fail=()=>reply({error:'Access expired or revoked'},403)
export async function grant(req,sql,env,user){
 if(req.method!=='POST'||user.role!=='Owner')return fail()
 const {kind,market,name,revoke}=await req.json()
 if(!['accounts','apps'].includes(kind))return fail()
 const [db]=await sql`SELECT rev,config FROM icm_catalog WHERE id=1`
 const target=db.config.ops?.[kind]?.find(x=>x.name===name&&x.enabled&&x.market===market)
 if(!target)return fail()
 const token=crypto.randomUUID()+crypto.randomUUID(),digest=await sign(env.ADMIN_KEY,'grant:'+token)
 const until=Date.now()+(kind==='apps'?30:7)*86400000
 const grants=(db.config._connections?.grants||[]).filter(g=>g.until>Date.now()&&!(g.kind===kind&&g.market===market&&g.name===name))
 if(!revoke)grants.push({digest,market,kind,name,until,policy:await sign(env.ADMIN_KEY,JSON.stringify(target))})
 const links={...db.config._connections,grants}
 const [saved]=await sql`UPDATE icm_catalog SET config=jsonb_set(config,'{_connections}',${JSON.stringify(links)}::jsonb),updated_at=now() WHERE id=1 AND rev=${db.rev} AND coalesce(config->'_connections','{}'::jsonb)=${JSON.stringify(db.config._connections||{})}::jsonb RETURNING rev`
 if(!saved)return reply({error:'Refresh and retry'},409)
 await log(sql,user,(revoke?'Revoked ':'Issued ')+kind+' · '+name)
 return reply({rev:saved.rev,value:revoke?'':kind==='apps'?token:new URL(req.url).origin+'/wholesale#'+token,until})
}
export async function external(req,sql,env,kind){
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return fail()
 const key=req.headers.get('authorization')||''
 if(!/^Bearer [a-f0-9-]{72}$/.test(key))return fail()
 const digest=await sign(env.ADMIN_KEY,'grant:'+key.slice(7))
 const [db]=await sql`SELECT rev,items,config FROM icm_catalog WHERE id=1`
 const g=db.config._connections?.grants?.find(x=>x.kind===kind&&x.until>Date.now()&&equal(x.digest,digest))
 if(!g)return fail()
 const m=g.market,t=db.config.ops?.[kind]?.find(x=>x.enabled&&x.market===m&&x.name===g.name)
 if(!t||!equal(g.policy,await sign(env.ADMIN_KEY,JSON.stringify(t)))||!db.config.activeMarkets.includes(m))return fail()
 const b=await req.json().catch(()=>null)
 if(!b)return reply({},400)
 if(kind==='apps'){
 if(!t.scopes?.includes(b.action))return fail()
 if(b.action==='inventory.read')return reply({market:m,rev:db.rev,stock:db.items.filter(x=>x.prices[m]).map(x=>({sku:x.sku,stock:x.prices[m].stock}))})
 if(b.action==='sales.read'&&db.config._connections.analytics?.enabled){
 const rows=await sql`SELECT status,count(*)::int AS orders,sum((details->>'total')::numeric) AS amount FROM icm_orders WHERE details->>'market'=${m} GROUP BY status`
 return reply({market:m,rows})
 }
 if(b.action==='inventory.write'&&Number.isSafeInteger(b.stock)&&b.stock>=0&&b.stock<=9999999&&b.rev===db.rev){
 const p=db.items.find(x=>x.sku===b.sku)?.prices[m]
 if(!p)return reply({error:'Unknown SKU'},404)
 move(p,b.stock-p.stock,'Hosted app · '+t.name)
 const [saved]=await sql`UPDATE icm_catalog SET items=${JSON.stringify(db.items)}::jsonb,rev=rev+1,updated_at=now() WHERE id=1 AND rev=${db.rev} RETURNING rev`
 if(saved){await log(sql,{role:'Owner'},'App stock · '+t.name+' · '+b.sku+' · '+m+' · '+b.stock);return reply(saved)}
 }
 return reply({error:'Invalid operation or stale revision'},409)
 }
 if(b.action==='catalog')return reply({name:t.name,market:m,currency:markets[m],units:t.units,percent:t.percent,items:publicItems(db.items,m,false).filter(p=>!t.skus.length||t.skus.includes(p.sku)).map(p=>({sku:p.sku,title:p.title,price:p.sale??p.price,stock:p.stock,image:p.images[0]}))})
 if(!['quote','place'].includes(b.action))return fail()
 const input={lines:b.lines,market:m,company:t.name,buyer:{...b.buyer,email:t.email},id:b.id,total:b.total,grantRev:db.rev}
 const r=await orders(new Request(req.url,{method:'POST',body:JSON.stringify(input)}),sql,b.action==='quote'?'partnerQuote':'partner')
 if(!r.ok||b.action==='quote')return r
 const d=await r.json()
 return reply({id:d.id,receipt:await receipt(env,d.id)})
}
