import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {timingSafeEqual} from 'node:crypto'
import {integration,jobs,sync,requirements} from './integrations.mjs'
import {sign,unseal,archive,review} from './vault.mjs'
crypto.subtle.timingSafeEqual=timingSafeEqual
const db=new PGlite()
await db.exec(readFileSync('schema.sql','utf8'))
const sql=async (parts,...params)=>(await db.query(parts.reduce((s,x,i)=>s+'$'+i+x),params)).rows
const meta=new Map(),map=new Map(),store={
 put:async(k,v,o)=>{meta.set(k,o);map.set(k,v)},delete:async k=>map.delete(k),
 get:async(k,type)=>type==='json'?JSON.parse(map.get(k)||'null'):map.get(k)??null,
 list:async({prefix})=>({keys:[...map.keys()].filter(x=>x.startsWith(prefix)).map(name=>({name,metadata:meta.get(name)?.metadata}))})
}
const env={...Object.fromEntries(Object.values(requirements).flat().map(k=>[k,'test'])),ADMIN_KEY:'X'.repeat(40),ICM_VAULT:store,SHIP_FROM_JSON:'{}',SELLER_JSON:'{"name":"Sample & Sons","country":"AE","address":"Test"}' ,EINVOICE_ENDPOINT:'https://example.org/submit',TIKTOK_SKUS_JSON:'{"AE":{"QA":{"product":"1","sku":"2","warehouse":"3"}}}'}
const product={arabic:'',variant:'',arDescription:'',sku:'QA',title:'Test',prices:{AE:{stock:8,price:20,sale:null}},status:'Active',image:'https://example.org/p.png',description:'QA',category:'Test',brand:'Brand'}
const config={_connections:Object.fromEntries(['payments','mail','meta','google','invoice','tiktok'].map(id=>[id,{enabled:true}])),name:'QA',email:'test@example.org',privacy:'https://example.org/p',returns:'https://example.org/r',shippingPolicy:'https://example.org/s',shipping:{AE:0}}
await sql`UPDATE icm_catalog SET items=${JSON.stringify([product])}::jsonb,config=${JSON.stringify(config)}::jsonb`
const origin='https://example.org'
const run=(path,body,extra={},owner=true)=>integration(new Request(origin+'/api/integrations/'+path,{method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,headers:{origin,'content-type':'application/json',...(owner?{Authorization:'Bearer '+env.ADMIN_KEY}:{}),...extra}}),env,sql)
const check=async(body)=>{const r=await run('manage',body),data=await r.json();assert.equal(r.status,200,JSON.stringify(data));return data}
assert.equal((await run('status',null,{},false)).status,403)
const toggle=(provider,mode,extra={})=>check({action:'configure',provider,mode,...extra})
await toggle('meta','update')
assert.equal((await (await run('status')).json()).connections.meta.version,2)
const event={user:crypto.randomUUID(),session:crypto.randomUUID(),event:'custom_guide',market:'AE',device:'Mobile',source:'Direct',consent:true,email:'not-collected'}
const hit=data=>run('event',data,{'sec-fetch-site':'same-origin','content-length':String(JSON.stringify(data).length)},false)
assert.equal((await hit(event)).status,404)
await toggle('visitors','install')
await toggle('visitors','enable')
assert.equal((await hit(event)).status,400)
await toggle('visitors','preferences',{events:['custom_guide']})
assert.equal((await hit({...event,consent:false})).status,400)
assert.equal((await hit(event)).status,200)
assert.equal((await run('visits',null,{},false)).status,403)
const traffic=await (await run('visits')).json()
assert.equal(traffic.rows.length,1)
assert.equal(traffic.rows[0].event,'custom_guide')
assert.ok(!JSON.stringify(traffic).includes('not-collected')&&!JSON.stringify(traffic).includes(event.user))
await toggle('visitors','disable')
assert.equal((await hit(event)).status,404)
assert.equal((await run('visits')).status,404)
await toggle('visitors','remove')
const pack={id:'report-qa',version:1,name:'Test',author:'QA',events:['page_view']}
const manageReport=(mode,item)=>toggle('community','community',{report:{mode,provider:pack.id,package:item}})
await manageReport('publish',pack)
await manageReport('install')
await manageReport('enable')
await manageReport('publish',{...pack,version:2})
assert.deepEqual(await (await run('community',null,{},false)).json(),[{...pack,version:2}])
await manageReport('update')
assert.equal((await (await run('status')).json()).packs[0].installed.version,2)
await manageReport('disable')
await manageReport('remove')
await manageReport('withdraw')
assert.deepEqual(await (await run('community',null,{},false)).json(),[])
let requests=[]
globalThis.fetch=async (url,opts)=>{
 requests.push(url)
 if(url.includes('checkout/sessions'))return Response.json({id:'cs_test',url:'https://checkout.stripe.com/test'})
 if(url.includes('stripe.com/v1/refunds'))return Response.json({id:'re_test',status:'succeeded'})
 if(url.includes('/addresses/'))return Response.json({results:[]})
 if(url.includes('shipments'))return Response.json({rates:[{object_id:'rate',provider:'mock',servicelevel:{name:'plain'},amount:5,currency:'AED'}]})
 if(url.includes('transactions'))return Response.json({status:'SUCCESS',object_id:'ship',tracking_number:'TRK',label_url:'https://example.org/test'})
 if(url.includes('googleapis.com/token'))return Response.json({access_token:'test'})
 if(url.includes('merchantapi'))return Response.json({})
 if(url.includes('facebook'))return Response.json({handles:['ok']})
 if(url.includes('tiktok'))return Response.json({code:0})
 if(url.includes('submit'))return Response.json({status:'queued',reference:'ok'})
 if(url.includes('resend'))return Response.json({id:'sent'})
 throw Error('Unknown mock request')
}
const id=crypto.randomUUID(),cart={id,total:20,market:'AE',lines:[['QA',1]],buyer:{name:'Example Buyer',email:'buyer@example.org',phone:'+971 12345678',city:'Dubai',address:'Test'}} 
assert.equal((await run('pay',cart)).status,200)
assert.equal((await run('pay',cart)).status,409)
const ev={type:'checkout.session.completed',data:{object:{metadata:{order:id},id:'cs_test',payment_status:'paid',currency:'aed',amount_total:2000,payment_intent:'pi_test'}}}
const t=Math.floor(Date.now()/1000)
const sig='t='+t+',v1='+await sign(env.STRIPE_WEBHOOK_SECRET,t+'.'+JSON.stringify(ev))
assert.equal((await run('webhook',ev)).status,400)
assert.equal((await (await run('paid',{id,session:'cs_test'})).json()).confirmed,false)
for(let i=0;i<2;i++)assert.equal((await run('webhook',ev,{'stripe-signature':sig})).status,200)
assert.equal((await sql`SELECT details FROM icm_orders`)[0].details.payment.state,'paid')
assert.equal((await (await run('paid',{id,session:'cs_test'})).json()).confirmed,true)
await sql`UPDATE icm_orders SET status='Confirmed'`
const shipping=async()=> (await (await run('shipping')).json()).shipping
const configure=(mode,values)=>check({action:'configure',provider:'shippo',mode,values})
const tracking={action:'tracking',provider:'shippo',id}
assert.equal(await shipping(),'manual')
const calls=requests.length
assert.equal((await run('manage',tracking)).status,400)
assert.equal(requests.length,calls)
assert.equal((await run('manage',{action:'configure',mode:'install',provider:'shippo'},{},false)).status,403)
await configure('install')
assert.equal(await shipping(),'manual')
const secrets={SHIPPO_TOKEN:'mock-shippo-token',SHIP_FROM_JSON:JSON.stringify({name:'Test',street1:'Address',city:'Dubai',country:'AE',zip:'00000',phone:'123456789'})}
assert.equal((await run('manage',{action:'configure',provider:'shippo',mode:'save',values:secrets})).status,400)
delete env.SHIPPO_TOKEN;delete env.SHIP_FROM_JSON
assert.equal(await shipping(),'manual')
assert.equal(requests.length,calls)
await configure('enable')
assert.equal(await shipping(),'manual')
await configure('save',secrets)
assert.equal(await shipping(),'shippo')
assert.ok(!(await (await run('status')).text()).includes(secrets.SHIPPO_TOKEN))
assert.ok(!JSON.stringify(await sql`SELECT config FROM icm_catalog`).includes(secrets.SHIPPO_TOKEN))
await check({action:'rates',provider:'shippo',id,length:'10',height:'5',width:'10',weight:'1'})
await check({action:'label',provider:'shippo',id,rate:'rate'})
await check(tracking)
await sql`UPDATE icm_orders SET status='Shipped'`
await jobs(sql,env)
assert.equal((await sql`SELECT details FROM icm_orders`)[0].details.shippo.state,'SUCCESS')
const savedKey=[...map.keys()].find(k=>k.startsWith('services/shippo/'))
const savedValue=map.get(savedKey)
map.delete(savedKey)
assert.equal(await shipping(),'manual')
map.set(savedKey,savedValue)
await configure('disable')
assert.equal(await shipping(),'manual')
const count=requests.length
assert.equal((await run('manage',tracking)).status,400)
await jobs(sql,env)
assert.equal(requests.length,count)
await configure('remove')
assert.equal(await shipping(),'manual')
assert.equal((await sql`SELECT details FROM icm_orders`)[0].details.tracking,'TRK')
assert.equal([...map.keys()].filter(k=>k.startsWith('services/shippo/')).length,0)
await check({action:'configure',mode:'save',provider:'mail',values:{RESEND_API_KEY:'secret-mail',MAIL_FROM:'example@example.org'}})
assert.ok(!(await (await run('status')).text()).includes('secret-mail'))
await check({action:'configure',mode:'remove',provider:'mail'})
for(const mode of ['install','enable'])await check({action:'configure',mode,provider:'mail'})
console.log('Add-on install, enable, polling, disable, removal and manual fallback passed')
assert.match((await check({action:'xml',id})).xml,/Sample &#38; Sons/)
await check({action:'invoice',id})
assert.equal((await run('manage',{action:'invoice',id})).status,400)
await sql`UPDATE icm_orders SET status='Returned'`
await check({action:'refund',id})
assert.equal((await run('manage',{action:'refund',id})).status,400)
for(const provider of ['google','meta','tiktok'])assert.equal((await sync(sql,env,provider,'AE')).submitted,1)
await check({action:'member',email:'qa@example.org',consent:'Local test'})
await check({action:'schedule',subject:'Example',text:'QA',date:new Date(Date.now()+120000).toISOString()})
assert.deepEqual((await jobs(sql,env)).errors,[])
const key=[...map.keys()].find(k=>k.startsWith('backup/'))
assert.equal((await unseal(env,key)).catalog.items.length,1)
await assert.rejects(()=>unseal({...env,ADMIN_KEY:'Y'.repeat(40)},key))
assert.equal((await review(sql,env,key,false)).orders,1)
await sql`UPDATE icm_catalog SET items='[]'`
await review(sql,env,key,true,(await sql`SELECT rev FROM icm_catalog`)[0].rev)
assert.equal((await sql`SELECT items FROM icm_catalog`)[0].items[0].status,'Draft')
assert.equal(requests.filter(x=>x.includes('resend')).length,0)
const {plan}=await import('./marketing.mjs')
const journeys=plan({welcome:{enabled:true},cart:{enabled:true},checkout:{enabled:true}},'AE')
await sql`UPDATE icm_catalog SET config=config||${JSON.stringify({activeMarkets:['AE'],marketing:{AE:journeys}})}::jsonb`
await run('remind',{stage:'cart',consent:true,email:'qa@example.org',market:'AE',lines:[['QA',1]]},{},false)
const bagKey=[...map.keys()].find(k=>k.startsWith('remind/'))
assert.equal((await unseal(env,bagKey)).stage,'cart')
await run('remind',{consent:true,email:'qa@example.org',market:'AE',lines:[['QA',2]]},{},false)
const reminderKey=[...map.keys()].find(k=>k.startsWith('remind/'))
assert.equal((await unseal(env,reminderKey)).stage,'checkout')
const {seal}=await import('./vault.mjs')
await seal(env,reminderKey,{...await unseal(env,reminderKey),at:Date.now()-3700000})
assert.deepEqual((await jobs(sql,env)).errors,[])
const resumeKey=[...map.keys()].find(k=>k.startsWith('resume/'))
assert.ok(resumeKey)
assert.deepEqual(await (await run('resume',{id:resumeKey.slice(7)},{},false)).json(),{market:'AE',lines:[['QA',2]]})
assert.equal(requests.filter(x=>x.includes('resend')).length,1)
const {restoreEmpty}=await import('./restore-archive.mjs')
const snapshot=await unseal(env,key)
await assert.rejects(()=>restoreEmpty(sql,snapshot),/not empty/)
const other=new PGlite()
await other.exec(readFileSync('schema.sql','utf8'))
const clean=async(parts,...params)=>(await other.query(parts.reduce((s,x,i)=>s+'$'+i+x),params)).rows
assert.equal((await restoreEmpty(clean,snapshot)).orders,1)
await assert.rejects(()=>restoreEmpty(clean,snapshot),/not empty/)
await check({action:'member',market:'AE',email:'new@example.org',consent:'Local test'})
for(const k of [...map.keys()].filter(k=>k.startsWith('member/'))){
 const person=await unseal(env,k)
 if(person.email==='new@example.org')await seal(env,k,{...person,at:Date.now()-4000000})
}
for(let i=0;i<2;i++)assert.deepEqual((await jobs(sql,env)).errors,[])
assert.equal(requests.filter(x=>x.includes('resend')).length,2)
const {forecast,event:growthEvent,dispatch}=await import('./growth.mjs')
const {offers}=await import('./marketing.mjs')
const tokenKey=[...map.keys()].find(k=>k.startsWith('offer/'))
assert.ok(tokenKey)
const redeem=async email=>offers(sql,{marketing:{AE:journeys},deals:[]},{code:tokenKey.slice(6),market:'AE',buyer:{email}},'',code=>unseal(env,'offer/'+code))
assert.equal((await redeem('qa@example.org')).deals.length,1)
assert.equal((await redeem('other@example.org')).deals.length,0)
const track=[...map.keys()].find(k=>k.startsWith('touch/')).slice(6)
assert.equal((await run('go?id='+track,null,{},false)).status,302)
assert.ok((await (await run('growth?market=AE')).json()).metrics)
const people=forecast(Array.from({length:6},(_,i)=>({created_at:new Date(Date.now()-100*86400000),total:23,email:i})))
assert.equal(people[0].value,23)
assert.ok(growthEvent('birthday',{birthday:new Date().toISOString().slice(5,10)},null,{},'AE'))
assert.ok(growthEvent('stock',{watch:'QA',stock:0,watchAt:1},null,{items:[product]},'AE'))
const member=[...map.keys()].find(k=>k.startsWith('member/')).slice(7)
for(const channel of ['WhatsApp','SMS']){
 const calls=[]
 const ok=await dispatch({env:{...env,TWILIO_ACCOUNT_SID:'test',TWILIO_AUTH_TOKEN:'test',TWILIO_SMS_FROM:'+12345678901',TWILIO_WA_FROM:'+12345678901',TWILIO_WA_TEMPLATE:'test'},hash:member,person:{phone:'+12345678902',channels:[channel]},k:'review',m:'AE',r:{...journeys.review,channel},id:channel,url:origin,items:[],request:async(url,options)=>{calls.push(options.body);return {sid:'fake'}},origin})
 assert.ok(ok)
 assert.ok(calls[0].get(channel==='SMS'?'Body':'ContentSid'))
}
console.log('Private code, attribution, audience, forecast and simulated Twilio passed')

await other.close()
await db.close()
console.log('Local integration tests passed with simulated providers and KV')
