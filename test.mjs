import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {timingSafeEqual} from 'node:crypto'
import {handle} from './worker.mjs'
crypto.subtle.timingSafeEqual=timingSafeEqual
const db=new PGlite()
await db.exec(readFileSync('schema.sql','utf8'))
const sql=async (parts,...params)=>(await db.query(parts.reduce((s,x,i)=>s+'$'+i+x),params)).rows
let env={ADMIN_KEY:'X'.repeat(40)}
const {session,authorized}=await import('./sessions.mjs')
const request=(method,token='',origin='https://example.org')=>new Request('https://example.org/api/session',{method,headers:{Origin:origin,Cookie:token,...(method==='POST'?{Authorization:'Bearer '+env.ADMIN_KEY}:{})}})
const start=await session(request('POST'),env,sql)
const header=start.headers.get('Set-Cookie'), token=header.split(';')[0]
for(const flag of ['Secure','HttpOnly','SameSite=Strict','Max-Age=604800'])assert.ok(header.includes(flag))
assert.ok(await authorized(request('GET',token),env,sql))
assert.equal(await authorized(request('PUT',token,'https://other.example'),env,sql),false)
assert.equal((await session(request('DELETE',token),env,sql)).status,200)
assert.equal(await authorized(request('GET',token),env,sql),false)
const exp=(await session(request('POST'),env,sql)).headers.get('Set-Cookie').split(';')[0]
await db.exec("update icm_sessions set expires_at=now()-interval '1 day'")
assert.equal(await authorized(request('GET',exp),env,sql),false)
console.log('Session refresh, expiry, origin and logout checks passed')
const call=(method,body,auth=true)=>handle(new Request('https://example.org/api/catalog',{method,body:JSON.stringify(body),headers:auth?{Authorization:'Bearer '+env.ADMIN_KEY}:{}}),env,sql)
assert.equal((await call('GET',undefined,false)).status,401)
let a={rev:0,rows:[{title:'QA',arabic:'منزل',sku:'QA1',brand:'',variant:'',category:'Home',description:'',arDescription:'',status:'Draft',image:'',prices:{KW:{price:3.405,sale:null,stock:4}}}]}
assert.equal((await call('PUT',a)).status,200)
assert.equal((await call('PUT',a)).status,409)
assert.deepEqual(await (await call('GET')).json(),{...a,rev:1,config:{}})
assert.equal((await call('PUT',{rev:1,rows:a.rows.concat(a.rows)})).status,400)
const enriched={...a.rows[0],family:"QA1",collections:["Gifts"],gallery:["https://example.com/b.webp"]}
assert.equal((await call("PUT",{rev:1,rows:[enriched]})).status,200)
assert.deepEqual((await (await call("GET")).json()).rows,[enriched])
for(const invalid of [{gallery:["file:///bad"]},{collections:["A","a"]},{family:"!!!"}])assert.equal((await call("PUT",{rev:2,rows:[{...enriched,...invalid}]})).status,400)
const {orders,settings}=await import('./commerce.mjs')
const cfg=settings({marketing:{KW:{threshold:8,welcome:{enabled:true},repeat:{enabled:true}}},name:'QA',shipping:{KW:1},privacy:'https://example.org/p',shippingPolicy:'https://example.org/s',returns:'https://example.org/r',email:'owner@example.org',deals:[{type:'Percent',market:'KW',enabled:true,code:'TEST10',value:10,min:1}]})
const product={...enriched,status:'Active',image:'https://example.org/image'}
assert.equal((await call('PUT',{rev:2,rows:[product],config:cfg})).status,200)
const order=(action,b)=>orders(new Request('https://example.org/api/'+action,{method:'POST',body:JSON.stringify(b)}),sql,action)
const input={id:crypto.randomUUID(),buyer:{email:'qa@example.org',name:'QA Person',city:'Kuwait',phone:'+965 55555555',address:'Test Street'},market:'KW',code:'test10',lines:[['QA1',2]]}
const q=await (await order('quote',input)).json()
assert.equal(q.total,7.129)
const offer=async(code,n=2)=>order('quote',{...input,code,lines:[['QA1',n]]})
assert.equal((await (await offer('WELCOME10')).json()).total,q.total)
assert.equal((await (await offer('WELCOME10',3)).json()).shipping,0)
assert.equal((await offer('NEXT10')).status,400)
assert.throws(()=>settings({...cfg,marketing:{KW:{cart:{enabled:true,code:'TEST10'}}}}),/Duplicate offer/)
assert.equal((await order('checkout',{...input,total:0})).status,409)
assert.equal((await order('checkout',{...input,total:q.total})).status,200)
assert.equal((await order('checkout',{...input,total:q.total})).status,409)
assert.equal((await (await call('GET')).json()).rows[0].prices.KW.stock,2)
assert.equal((await offer('WELCOME10')).status,400)
assert.equal((await offer('NEXT10')).status,200)
assert.equal((await order('orders',{id:input.id,status:'Cancelled'})).status,200)
assert.equal((await order('orders',{id:input.id,status:'Cancelled'})).status,409)
assert.equal((await (await call('GET')).json()).rows[0].prices.KW.stock,4)
console.log('COD totals, duplicate request, stock decrement and cancellation passed')

console.log('Postgres read, write, stale revision, validation and missing key passed.')
const report=async query=>(await orders(new Request('https://example.org/api/orders?'+query),sql,'orders')).json()
assert.equal((await report('view=summary')).totals[0].n,1)
assert.equal((await report('view=Customers&q=Person'))[0].n,1)
assert.equal((await report('view=Orders&market=AE')).length,0)
assert.equal((await report('view=Orders&status=Cancelled&q=qa1'))[0].details.history[0].status,'Cancelled')
const contacts=[{email:'new@example.org',name:'Before purchase',market:'AE',note:'Private detail',labels:'VIP'},{email:'qa@example.org',name:'Updated name',market:'KW',note:'',labels:''}]
await sql`UPDATE icm_catalog SET config=jsonb_set(config,'{profiles}',${JSON.stringify(contacts)}::jsonb) WHERE id=1`
const firstContacts=await report('view=Customers&segment=none&market=AE')
assert.equal(firstContacts.length,1)
assert.equal(firstContacts[0].n,0)
assert.equal(firstContacts[0].last_order,null)
assert.equal(JSON.stringify(firstContacts).includes('Private detail'),false)
const combined=await report('view=Customers&q=Updated')
assert.equal(combined.length,1)
assert.equal(combined[0].n,1)
assert.equal((await report('view=Customers&segment=none&market=KW')).length,0)
const merged=[{...contacts[1],email:'main@example.org',linked:['qa@example.org']}]
await sql`UPDATE icm_catalog SET config=jsonb_set(config,'{profiles}',${JSON.stringify(merged)}::jsonb) WHERE id=1`
assert.equal((await report('view=Customers&q=Updated'))[0].n,1)
assert.equal((await report('view=Orders&email=main@example.org')).length,1)
await sql`UPDATE icm_catalog SET config=jsonb_set(config,'{profiles}','[]'::jsonb) WHERE id=1`
console.log('Independent customer profiles, filters, privacy and history merge passed')
const tracking={trackingUrl:'https://example.org/track',action:'fulfillment',id:input.id,version:0,note:'Internal',carrier:'Test',tracking:'123'}
assert.equal((await order('orders',{...tracking,trackingUrl:'javascript:alert(1)'})).status,400)
assert.equal((await order('orders',tracking)).status,200)
assert.equal((await report('view=Orders&email=qa%40example.org'))[0].details.trackingUrl,tracking.trackingUrl)
assert.equal((await order('orders',tracking)).status,409)
assert.equal((await report('view=Orders&email=qa%40example.org'))[0].details.note,'Internal')
assert.equal((await report('view=Orders&tracking=yes&payment=cod')).length,1)
assert.equal((await report('view=Orders&tracking=no')).length,0)
assert.equal((await report('view=Orders&payment=paid')).length,0)
console.log('Orders, reports and concurrent notes passed')
assert.equal((await report("view=summary")).coupons.length,0)
assert.equal((await (await order("orders",{action:"search",view:"Customers",segment:"repeat"})).json()).length,0)
const base='https://example.org'
const login=async key=>(await session(new Request(base+'/api/session',{method:'POST',headers:{Origin:base,Authorization:'Bearer '+key}}),env,sql)).headers.get('Set-Cookie')?.split(';')[0]
const owner=await login(env.ADMIN_KEY)
const rpc=(cookie,path,data)=>handle(new Request(base+'/api/'+path,{method:data?'POST':'GET',headers:{Origin:base,Cookie:cookie},body:data?JSON.stringify(data):undefined}),env,sql)
const grant=async role=>(await (await rpc(owner,'team',{action:'create',name:'Test '+role,role})).json()).key
const viewKey=await grant('Viewer'),view=await login(viewKey),fulfill=await login(await grant('Fulfillment'))
assert.equal((await rpc(view,'catalog')).status,403)
assert.equal((await rpc(view,'team')).status,403)
assert.equal((await rpc(fulfill,'drive',{action:'restore'})).status,403)
assert.equal((await rpc(view,'orders',{action:'search',view:'Orders'})).status,200)
const viewer=(await (await rpc(owner,'team')).json()).people.find(x=>x.role==='Viewer')
assert.equal((await rpc(view,'orders',{id:input.id,status:'Confirmed'})).status,403)
assert.equal((await rpc(owner,'team',{action:'disable',id:viewer.id})).status,200)
assert.equal((await rpc(view,'orders')).status,401)
assert.equal(await login(viewKey),undefined)
const newOrder={...input,id:crypto.randomUUID(),total:q.total}
assert.equal((await order('checkout',newOrder)).status,200)
const delivery={id:newOrder.id,action:'address',buyer:{...input.buyer,city:'Dubai'},version:0}
assert.equal((await rpc(fulfill,'orders',delivery)).status,403)
assert.equal((await rpc(owner,'orders',delivery)).status,200)
assert.equal((await rpc(owner,'orders',delivery)).status,409)
assert.equal((await report('view=Customers&segment=due')).length,0)
assert.equal((await report('view=Customers&segment=vip')).length,0)
const amendment={id:newOrder.id,action:'reprice',version:1,lines:[['QA1',1]],code:''}
const preview=await (await rpc(owner,'orders',amendment)).json()
const amend={...amendment,action:'amend',preview}
assert.equal((await rpc(fulfill,'orders',amend)).status,403)
assert.equal((await rpc(owner,'orders',{...amend,preview:{...preview,total:0}})).status,409)
assert.equal((await rpc(owner,'orders',amend)).status,200)
assert.equal((await rpc(owner,'orders',amend)).status,409)
assert.equal((await (await call('GET')).json()).rows[0].prices.KW.stock,3)
const restoreOrder={...amendment,version:2,lines:input.lines,code:input.code}
assert.equal((await rpc(owner,'orders',{...restoreOrder,action:'amend',preview:await (await rpc(owner,'orders',restoreOrder)).json()})).status,200)
for(const status of ['Confirmed','Shipped','Delivered','Returned'])assert.equal((await rpc(fulfill,'orders',{id:newOrder.id,status})).status,200)
const refund={action:'refund',amount:7.129,id:newOrder.id,reference:'Manual-123'}
assert.equal((await rpc(fulfill,'orders',refund)).status,403)
assert.equal((await rpc(owner,'orders',{...refund,amount:9})).status,400)
assert.equal((await rpc(owner,'orders',refund)).status,200)
assert.equal((await rpc(owner,'orders',refund)).status,400)
assert.equal((await (await call('GET')).json()).rows[0].prices.KW.stock,4)
await db.exec(`UPDATE icm_catalog SET config=config||'{"driveClient":"test.apps.googleusercontent.com"}'::jsonb`)
const partial={...newOrder,id:crypto.randomUUID()}
assert.equal((await order('checkout',partial)).status,200)
const shipment={id:partial.id,action:'ship',version:0,index:0,units:1,ref:'PK-A'}
assert.equal((await rpc(owner,'orders',shipment)).status,409)
assert.equal((await rpc(owner,'orders',{id:partial.id,status:'Confirmed'})).status,200)
assert.equal((await rpc(fulfill,'orders',shipment)).status,200)
assert.equal((await rpc(fulfill,'orders',shipment)).status,409)
assert.equal((await rpc(owner,'orders',{id:partial.id,status:'Cancelled'})).status,409)
assert.equal((await rpc(fulfill,'orders',{...shipment,version:1,ref:'PK-B'})).status,200)
assert.equal((await rpc(owner,'orders',{id:partial.id,status:'Delivered'})).status,200)
assert.equal((await rpc(owner,'orders',{...shipment,action:'receive',version:2})).status,200)
assert.equal((await (await call('GET')).json()).rows[0].prices.KW.stock,3)
assert.equal((await rpc(owner,'orders',{id:partial.id,status:'Returned'})).status,200)
assert.equal((await (await call('GET')).json()).rows[0].prices.KW.stock,4)
assert.equal((await rpc(fulfill,'orders',{action:'search',view:'business'})).status,403)
await db.exec("UPDATE icm_catalog SET config=jsonb_set(config,'{deals,0,limit}','1')")
assert.equal((await order('quote',input)).status,400)
await db.exec(`UPDATE icm_catalog SET config=jsonb_set(config,'{deals}','[{"code":"CREDIT","market":"KW","value":10,"type":"Fixed","enabled":true,"credit":true,"min":0}]'::jsonb)`)
const gc={...input,code:'CREDIT',id:crypto.randomUUID()}
const gq=await (await order('quote',gc)).json()
assert.equal(gq.total,1)
assert.equal((await order('checkout',{...gc,total:gq.total})).status,200)
assert.equal((await (await order('quote',gc)).json()).discount,3.19)
assert.equal((await rpc(owner,'orders',{id:gc.id,status:'Cancelled'})).status,200)
assert.equal((await (await order('quote',gc)).json()).discount,gq.discount)
console.log('Partial shipments, return balances, coupon cap and restricted reports passed')
const driveRequest={id:'test.apps.googleusercontent.com',action:'save',token:'mock-access-token',seconds:200}
assert.equal((await rpc(owner,'drive',driveRequest)).status,200)
const restore={id:driveRequest.id,action:'restore'}
assert.equal((await (await rpc(owner,'drive',restore)).json()).token,driveRequest.token)
assert.equal((await (await rpc(await login(env.ADMIN_KEY),'drive',restore)).json()).connected,false)
assert.equal((await rpc(owner,'drive',{action:'clear'})).status,200)
assert.equal((await (await rpc(owner,'drive',restore)).json()).connected,false)
console.log('Role checks, session revocation, Drive isolation, refund and return tests passed')
await db.exec('DROP TABLE icm_activity; ALTER TABLE icm_sessions DROP COLUMN staff_id; ALTER TABLE icm_sessions DROP COLUMN drive; DROP TABLE icm_staff;')
const legacy=await login(env.ADMIN_KEY)
assert.equal((await rpc(legacy,'team')).status,503)
const result=await rpc(legacy,'drive',driveRequest)
const sealed=result.headers.get('Set-Cookie').split(';')[0]
assert.ok(!sealed.includes('mock-access-token'))
assert.equal((await (await rpc(legacy+'; '+sealed,'drive',restore)).json()).token,'mock-access-token')
assert.equal((await (await rpc((await login(env.ADMIN_KEY))+'; '+sealed,'drive',restore)).json()).connected,false)
console.log('Original schema login and encrypted session cookie passed')
await db.close()
