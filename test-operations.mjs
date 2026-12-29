import assert from 'node:assert/strict'
import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import {timingSafeEqual} from 'node:crypto'
import {settings,orders} from './commerce.mjs'
import {handle} from './worker.mjs'
import {receipt,service} from './desk.mjs'
crypto.subtle.timingSafeEqual=timingSafeEqual
const db=new PGlite()
await db.exec(readFileSync('schema.sql','utf8'))
const sql=async (parts,...params)=>(await db.query(parts.reduce((s,x,i)=>s+'$'+i+x),params)).rows
const origin='https://example.org',env={ADMIN_KEY:'Q'.repeat(40)}
const request=(path,body,owner=true)=>new Request(origin+'/api/'+path,{method:body?'POST':'GET',headers:{origin,'Content-Type':'application/json',...(owner?{Authorization:'Bearer '+env.ADMIN_KEY}:{})},body:body?JSON.stringify(body):undefined})
const market='AE',base={enabled:true,market},buyer={name:'Sample Buyer',city:'Dubai',address:'Test street',phone:'123456789',email:'mail@example.org'}
const ops={bundles:[{...base,name:'Pair',parts:[{sku:'TEA',units:2}],off:4}],combineShipping:true,
flows:[{...base,name:'Check',action:'Task',condition:'Total',min:10,text:'Inspect order',trigger:'Order created'}],
accounts:[{...base,name:'Company',units:2,percent:30,skus:['TEA'],email:buyer.email}],
apps:[{...base,name:'Widget',url:'https://example.net/widget',version:2}]}
const cfg=settings({ops,email:buyer.email,returns:origin,shippingPolicy:origin,privacy:origin,shipping:{AE:5},deals:[{...base,code:'SHIP',type:'Shipping',automatic:true,min:0,value:0},{...base,code:'SAVE',type:'Fixed',value:3,min:0}]})
const rows=[{sku:'TEA',title:'Test tea',status:'Active',prices:{AE:{price:10,stock:40}}}]
await sql`UPDATE icm_catalog SET items=${JSON.stringify(rows)}::jsonb,config=${JSON.stringify(cfg)}::jsonb`
const baseOrder={id:crypto.randomUUID(),lines:[['TEA',2]],buyer,market}
const run=(action,input)=>orders(request(action,input),sql,action)
const desk=(path,input)=>handle(request(path,input),env,sql)
const read=async res=>{const d=await res.json();assert.equal(res.status,200,JSON.stringify(d));return d}
const q=await read(await run('quote',{...baseOrder,pos:true,company:'Company'}))
assert.equal(q.total,16)
assert.equal(q.bundle,'Pair')
assert.equal((await read(await run('quote',{...baseOrder,code:'SAVE'}))).total,17)
assert.equal((await read(await desk('deskQuote',{...baseOrder,company:'Company'}))).total,19)
assert.equal((await desk('deskQuote',{...baseOrder,company:'Company',buyer:{...buyer,email:'other@test.com'}})).status,400)
await read(await run('checkout',{...baseOrder,total:q.total}))
const token=await receipt(env,baseOrder.id)
const submit=t=>service(request('service',{token:t,submit:true,reason:'Changed mind'},false),env,sql)
assert.equal((await submit(token+'a')).status,403)
assert.equal((await read(await submit(token))).state,'Requested')
assert.equal((await submit(token)).status,409)
const snapshot=await read(await desk('desk?market=AE'))
assert.equal(snapshot.queue[0].work[0].text,'Inspect order')
await read(await desk('desk',{mode:'Approved',id:baseOrder.id}))
await read(await run('orders',{id:baseOrder.id,status:'Cancelled'}))
assert.equal((await read(await service(request('service',{token},false),env,sql))).state,'Completed')
assert.equal((await sql`SELECT items FROM icm_catalog`)[0].items[0].prices.AE.stock,40)
const sale={...baseOrder,id:crypto.randomUUID(),pos:true,total:16,cash:20}
assert.equal((await desk('manual',{...sale,cash:10})).status,400)
await read(await desk('manual',sale))
assert.equal((await desk('manual',sale)).status,409)
const [sold]=await sql`SELECT * FROM icm_orders WHERE id=${sale.id}`
assert.equal(sold.status,'Delivered')
assert.equal(sold.details.pos.change,4)
assert.equal((await sql`SELECT items FROM icm_catalog`)[0].items[0].prices.AE.stock,38)
assert.equal((await handle(request('desk?market=AE',null,false),env,sql)).status,401)
const frame=await desk('launcher?market=AE&name=Widget')
assert.equal(frame.status,200)
assert.match(frame.headers.get('content-security-policy'),/sandbox allow-scripts/)
assert.equal((await desk('launcher?market=AE&name=Unknown')).status,404)
const other={...baseOrder,id:crypto.randomUUID(),total:16}
await read(await run('checkout',other))
const last={...other,id:crypto.randomUUID()}
await read(await run('checkout',last))
const [flagged]=await sql`SELECT details FROM icm_orders WHERE id=${last.id}`
assert.ok(flagged.details.flags.length)
await read(await desk('desk',{id:last.id,mode:'review'}))
await read(await desk('desk',{id:last.id,mode:'done',index:0,at:flagged.details.work[0].at}))
assert.ok(!(await read(await desk('desk?market=AE'))).queue.some(x=>x.id===last.id))
for(const status of ['Confirmed','Shipped','Delivered'])await read(await run('orders',{id:last.id,status}))
const returnToken=await receipt(env,last.id)
assert.equal((await read(await submit(returnToken))).target,'Returned')
await read(await desk('desk',{id:last.id,mode:'Approved'}))
await read(await run('orders',{id:last.id,status:'Returned'}))
assert.equal((await read(await service(request('service',{token:returnToken},false),env,sql))).state,'Completed')
await db.close()
console.log('Operations, bundle + shipping, account pricing, receipt authorization, service queue, POS and hosted app checks passed')
