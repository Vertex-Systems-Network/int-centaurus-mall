import {report as spendReport,providers as spendProviders} from './addons/spend.mjs'
import {discuss} from './discussion.mjs'
import {canTranslate} from './regional.mjs'
import {scheduledRelease} from './workspace.mjs'
import {pushBatch} from './alerts.mjs'
import {languages} from './publishing.mjs'
import {smtp,smtpOn} from './smtp.mjs'
import {event,dispatch,insights} from './growth.mjs'
import {message,presets,qualifies,sequence} from './marketing.mjs'
import {risk,terminal,settle} from './terminal.mjs'
import {receipt} from './desk.mjs'
import {requirements} from './addons/providers.mjs'
export {requirements}
import {record,visits} from './addons/visitors.mjs'
import {shipping,activeShipping,serviceEnv,configure,publicState} from './addons/registry.mjs'
import {ubl} from './invoice-xml.mjs'
import {sign,equal,archive,review,seal,unseal} from './vault.mjs'
import {digits,markets} from './shared.mjs'
import {identity,log} from './sessions.mjs'
import {orders} from './commerce.mjs'
import {publicItems} from './live/catalog.mjs'
const ready=(env,key)=>requirements[key].every(k=>!!env[k])
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
const origin=env=>env.STORE_ORIGIN||'https://intcentauriusmall.pages.dev'
const headers=key=>({Authorization:'Bearer '+key,'Content-Type':'application/json'})
async function request(url,opts={}){
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000),...opts})
 if(!r.ok)throw Error(new URL(url).hostname+' · '+r.status)
 return r.status===204?{}:r.json()
}
const stripe=(env,path,body,id)=>request('https://api.stripe.com/v1/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+env.STRIPE_SECRET_KEY,...(id?{'Idempotency-Key':id}:{})},body:body?new URLSearchParams(body):undefined})
const minor=d=>Math.round(d.total*10**digits(d.market))
export async function webhook(raw,signature,key){
 const fields=signature.split(','),t=fields.find(x=>x.startsWith('t='))?.slice(2)
 if(!t||!/^\d+$/.test(t)||Math.abs(Date.now()/1000-Number(t))>300)return false
 const expected=await sign(key,t+'.'+raw)
 return fields.some(f=>f.startsWith('v1=')&&equal(expected,f.slice(3)))
}
async function update(sql,o,fields){
 const [r]=await sql`UPDATE icm_orders SET details=details||${JSON.stringify(fields)}::jsonb,updated_at=now() WHERE id=${o.id}::uuid AND status=${o.status} AND details=${JSON.stringify(o.details)}::jsonb RETURNING id`
 if(!r)throw Error('Order changed. Review provider before retrying.')
}
async function pay(req,sql,env){
 if(!ready(env,'payments'))return json({},404)
 const input=await req.clone().json()
 if(!['AE','SA','QA'].includes(input.market)||!(input.total>0))return json({error:'Choose cash on delivery for this currency or total.'},400)
 const response=await orders(req,sql,'online',env)
 if(!response.ok)return response
 const id=(await response.json()).id
 const [o]=await sql`SELECT * FROM icm_orders WHERE id=${id}::uuid`
 const d=o.details
 await env.ICM_VAULT?.put('frequent','payment',{expirationTtl:3024000})
 let session
 try{session=await stripe(env,'checkout/sessions',{mode:'payment','payment_method_types[0]':'card',client_reference_id:id,'metadata[order]':id,expires_at:String(Math.floor(Date.now()/1000)+2100),
 'line_items[0][price_data][currency]':markets[d.market].toLowerCase(),'line_items[0][price_data][unit_amount]':String(minor(d)),
 'line_items[0][price_data][product_data][name]':'Order '+id.slice(0,8),'line_items[0][quantity]':'1',
 success_url:origin(env)+'/?market='+d.market+'&paid='+id+'&session={CHECKOUT_SESSION_ID}',cancel_url:origin(env)+'/?market='+d.market+'&cancelled=1'},'checkout-'+id)}catch{
 await cancelExpired(sql,o)
 return json({error:'Checkout unavailable. Refresh and try again.'},503)
 }
 await update(sql,o,{payment:{state:'pending',session:session.id}})
 return json({url:session.url})
}
async function recordPaid(sql,env,o,s){
 const extra=await risk(stripe,env,s.payment_intent)
 const flags=[...o.details.flags||[]]
 if(['highest','elevated'].includes(extra.radar?.level))flags.push('Stripe Radar · '+extra.radar.level)
 await update(sql,o,{...extra,flags,...(flags.length>(o.details.flags||[]).length?{reviewed:null}:{}),payment:{state:'paid',session:s.id,intent:s.payment_intent}})
}
async function paymentEvent(req,sql,env){
 const raw=await req.text()
 if(!ready(env,'payments')||!await webhook(raw,req.headers.get('stripe-signature')||'',env.STRIPE_WEBHOOK_SECRET))return json({},400)
 const event=JSON.parse(raw),s=event.data.object
 if(!['checkout.session.completed','checkout.session.expired'].includes(event.type))return json({ignored:true})
 const [o]=await sql`SELECT * FROM icm_orders WHERE id::text=${s.metadata?.order||''}`
 if(!o||o.details.payment?.session!==s.id||o.status!=='Pending'||o.details.payment.state!=='pending')return json({ignored:true})
 if(event.type==='checkout.session.expired')return cancelExpired(sql,o)
 if(s.payment_status!=='paid'||minor(o.details)!==s.amount_total||markets[o.details.market].toLowerCase()!==s.currency)return json({},400)
 await recordPaid(sql,env,o,s)
 return json({ok:true})
}
async function cancelExpired(sql,o){
 const req=new Request('https://internal/orders',{method:'POST',body:JSON.stringify({id:o.id,status:'Cancelled'})})
 return orders(req,sql,'expire')
}
async function googleToken(e){
 const d=await request('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',client_id:e.GOOGLE_CLIENT_ID,client_secret:e.GOOGLE_CLIENT_SECRET,refresh_token:e.GOOGLE_REFRESH_TOKEN})})
 if(!d.access_token)throw Error('Merchant OAuth failed')
 return d.access_token
}
export async function sync(sql,env,provider,market,start=0){
 if(!['google','meta','tiktok'].includes(provider)||!ready(env,provider)||!Object.hasOwn(markets,market)||!Number.isSafeInteger(start)||start<0)throw Error('Check provider, market and credentials')
 const [state]=await sql`SELECT items,config FROM icm_catalog WHERE id=1`
 if(state.config.activeMarkets&&!state.config.activeMarkets.includes(market))throw Error('Inactive market')
 const mapping=provider==='tiktok'?JSON.parse(env.TIKTOK_SKUS_JSON):{}
 const rows=publicItems(state.items,market,false).filter(p=>provider!=='tiktok'||mapping[market]?.[p.sku])
 const currency=markets[market],token=provider==='google'?await googleToken(env):''
 const batch=rows.slice(start,start+12)
 for(const p of batch){
 const price=p.sale??p.price,link=origin(env)+'/products/'+p.handle+'?market='+market,image=p.images[0].replace(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]+).*$/,'https://drive.google.com/thumbnail?id=$1&sz=w1000')
 if(provider==='google'){
 const a=encodeURIComponent(env.MERCHANT_ID),source='accounts/'+a+'/dataSources/'+env.MERCHANT_SOURCE
 const productAttributes={title:p.title,description:p.description||p.title,link,imageLink:image,brand:p.brand||undefined,condition:'NEW',availability:p.stock?'IN_STOCK':'OUT_OF_STOCK',price:{amountMicros:String(Math.round(price*1e6)),currencyCode:currency}}
 await request('https://merchantapi.googleapis.com/products/v1/accounts/'+a+'/productInputs:insert?dataSource='+encodeURIComponent(source),{method:'POST',headers:headers(token),body:JSON.stringify({offerId:p.sku,contentLanguage:'en',feedLabel:market,productAttributes})})
 }else if(provider==='meta'){
 const data={name:p.title,description:p.description||p.title,url:link,image_url:image,brand:p.brand||state.config.name,condition:'new',price:Math.round(price*100),currency,availability:p.stock?'in stock':'out of stock',inventory:p.stock}
 const result=await request('https://graph.facebook.com/'+encodeURIComponent(env.META_VERSION)+'/'+encodeURIComponent(env.META_CATALOG_ID)+'/batch',{method:'POST',headers:headers(env.META_TOKEN),body:JSON.stringify({allow_upsert:true,requests:[{method:'UPDATE',retailer_id:p.sku,data}]})})
 if(result.validation_status?.some(r=>r.errors?.length)||!result.handles?.length)throw Error('Meta did not accept batch')
 }else{
 const map=mapping[market][p.sku]
 if(![map.product,map.sku,map.warehouse].every(x=>typeof x==='string'&&/^\d+$/.test(x)))throw Error('TikTok ID mapping missing')
 const path='/product/202309/products/'+map.product+'/inventory/update'
 const params={app_key:env.TIKTOK_APP_KEY,shop_cipher:env.TIKTOK_SHOP_CIPHER,timestamp:String(Math.floor(Date.now()/1000))}
 const body=JSON.stringify({skus:[{id:map.sku,inventory:[{warehouse_id:map.warehouse,quantity:p.stock}]}]})
 const secret=env.TIKTOK_APP_SECRET
 const signature=await sign(secret,secret+path+Object.entries(params).map(([k,v])=>k+v).join('')+body+secret)
 const res=await request('https://open-api.tiktokglobalshop.com'+path+'?'+new URLSearchParams({...params,sign:signature}),{method:'POST',headers:{'x-tts-access-token':env.TIKTOK_ACCESS_TOKEN,'Content-Type':'application/json'},body})
 if(res.code!==0)throw Error('TikTok rejected update · '+res.code)
 }
 }
 return {submitted:batch.length,total:rows.length,next:start+batch.length<rows.length?start+batch.length:0}
}
export function invoice(o,env){
 const d=o.details
 return {format:'icm-invoice-v1',reference:o.id,issueDate:o.created_at,market:d.market,currency:markets[d.market],seller:JSON.parse(env.SELLER_JSON||'{}'),registration:d.taxNumber,buyer:d.buyer,lines:d.lines.map(({sku,title,n,price})=>({sku,title,quantity:n,price})),subtotal:d.subtotal,shipping:d.shipping,discount:d.discount,tax:d.vat||0,taxRate:d.vatRate||0,taxIncluded:!!d.vatIncluded,total:d.total}
}
async function orderTask(env,sql,input){
 const [o]=await sql`SELECT * FROM icm_orders WHERE id::text=${input.id}`
 if(!o)throw Error('Order not found')
 const d=o.details,type=input.action
 if(type==='export')return invoice(o,env)
 if(type==='xml')return {xml:ubl(invoice(o,env))}
 if(type==='invoice'&&ready(env,'invoice')&&env.SELLER_JSON&&['Confirmed','Shipped','Delivered'].includes(o.status)&&!d.filing){
 const url=new URL(env.EINVOICE_ENDPOINT)
 if(url.protocol!=='https:')throw Error('HTTPS required')
 const record=invoice(o,env)
 if(!record.seller.name||!record.seller.country||!record.seller.address)throw Error("Seller name, address and country required")
 const filing=await request(url.href,{method:'POST',headers:{...headers(env.EINVOICE_TOKEN),'Idempotency-Key':o.id},body:JSON.stringify({...record,ubl:ubl(record)})})
 if(!filing.reference||!filing.status)throw Error('Missing provider receipt')
 await update(sql,o,{filing:{reference:String(filing.reference),status:String(filing.status)}})
 return {message:'Invoice submitted · '+filing.status}
 }
 if(type==='refund'&&ready(env,'payments')&&d.payment?.state==='paid'&&!d.refund&&['Returned','Cancelled'].includes(o.status)){
 const refund=await stripe(env,'refunds',{payment_intent:d.payment.intent},'refund-'+o.id)
 if(!['pending','succeeded'].includes(refund.status))throw Error('Review refund in Stripe')
 await update(sql,o,{refund:{amount:d.total,reference:refund.id,status:refund.status,at:new Date().toISOString()}})
 return {message:'Stripe refund · '+refund.status}
 }
 const addon=activeShipping(env)
 if(!addon||!addon.actions.includes(type)||input.provider!==addon.id)throw Error('Manual shipping is active or the selected add-on is unavailable.')
 return addon.perform({env,sql,o,input,request})

}
export const flags=env=>({visitors:env.links?.visitors?.enabled&&env.ICM_VAULT?env.links.visitors.events||[]:null,online:ready(env,'payments'),reminders:(smtpOn(env)||ready(env,'mail'))&&!!env.ICM_VAULT})
const emailKey=(env,email)=>sign(env.ADMIN_KEY,'subscription:'+email.toLowerCase().trim())
async function subscribe(env,input,sql){
 const email=String(input.email||'').trim().toLowerCase()
 if(!/^\S+@\S+\.\S+$/.test(email)||email.length>254||!input.consent)throw Error('Use a verified consent record')
 const hash=await emailKey(env,email)
 if(await env.ICM_VAULT.get('optout/'+hash))throw Error('Recipient opted out')
 const old=await unseal(env,'member/'+hash)
 if(old&&!input.profile)return {message:'Already subscribed'}
 const profile={}
 if(input.profile){
 if(!Object.hasOwn(markets,input.market))throw Error('Select a market')
 if(input.birthday&&(!/^\d\d-\d\d$/.test(input.birthday)||!Number.isFinite(Date.parse('2000-'+input.birthday))||new Date('2000-'+input.birthday).toISOString().slice(5,10)!==input.birthday))throw Error('Use MM-DD')
 profile.birthday=input.birthday||''
 if(input.watch){
 const [row]=await sql`SELECT items FROM icm_catalog WHERE id=1`
 const item=row.items.find(x=>x.sku===input.watch&&x.status==='Active'),p=item?.prices[input.market]
 if(!p)throw Error('Check watch SKU')
 Object.assign(profile,{watch:input.watch,watchAt:Date.now(),stock:p.stock,price:p.sale??p.price})
 }
 profile.channels=['SMS','WhatsApp'].filter(k=>input[k]===true)
 if(profile.channels.length){
 if(!/^\+[1-9]\d{7,14}$/.test(input.phone))throw Error('Enter international phone with +')
 profile.phone=input.phone
 }
 }
 await env.ICM_VAULT.put('frequent','mail',{expirationTtl:86400})
 await seal(env,'member/'+hash,{email,market:input.market,...profile,proof:String(input.consent).slice(0,300),at:old?.at||Date.now()},31536000)
 return {message:'Consent recorded for one year'}
}
async function reminder(req,env){
 if(!flags(env).reminders)return json({},404)
 const input=await req.json()
 if(input.consent===true&&typeof input.email==='string'&&input.email.length<255&&Object.hasOwn(markets,input.market)){
 const hash=await emailKey(env,input.email)
 const stage=input.stage==='cart'?'cart':'checkout',old=await unseal(env,'remind/'+hash)
 if(await unseal(env,'member/'+hash)&&(!old||old.stage==='cart'&&stage==='checkout')){await env.ICM_VAULT.put('frequent','mail',{expirationTtl:345600});await seal(env,'remind/'+hash,{stage,market:input.market,at:Date.now(),lines:Array.isArray(input.lines)?input.lines.slice(0,60).filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&x[0].length<=64&&Number.isInteger(x[1])&&x[1]>0&&x[1]<=99).map(([sku,n])=>[sku,n]):[]},345600)}
 }
 return json({ok:true})
}
async function send(env,hash,subject,text,id){
 if(!(smtpOn(env)||ready(env,'mail'))||await env.ICM_VAULT.get('optout/'+hash))return
 const person=await unseal(env,'member/'+hash)
 if(!person)return
 const stop=origin(env)+'/api/integrations/unsubscribe?key='+hash
 if(smtpOn(env))return smtp(env,person.email,subject,text+'\n\nUnsubscribe · '+stop)
 await request('https://api.resend.com/emails',{method:'POST',headers:{...headers(env.RESEND_API_KEY),'Idempotency-Key':id},body:JSON.stringify({from:env.MAIL_FROM,to:[person.email],subject,text:text+'\n\nUnsubscribe · '+stop})})
}
async function schedule(env,input){
 if(!(smtpOn(env)||ready(env,'mail')))throw Error('Configure mail first')
 const date=Date.parse(input.date)
 if(!Number.isFinite(date)||date<Date.now()+60000||date>Date.now()+2592000000||!input.subject?.trim()||input.subject.length>120||!input.text?.trim()||input.text.length>8000)throw Error('Choose a time within 30 days and enter subject and body')
 await env.ICM_VAULT.put('frequent','mail',{expirationTtl:3024000})
 const key='campaign/'+crypto.randomUUID()
 const list=await env.ICM_VAULT.list({prefix:'member/',limit:501})
 if(!list.keys.length||list.keys.length>500)throw Error('Campaign requires 1 to 500 opted-in members')
 await seal(env,key,{subject:input.subject,text:input.text,date,remaining:list.keys.map(x=>x.name.slice(7))},3024000)
 return {message:'Scheduled for '+list.keys.length+' members'}
}
async function lifecycle(sql,env,cfg){
 const kv=env.ICM_VAULT
 if(!cfg.activeMarkets?.some(m=>Object.keys(presets).some(k=>!['cart','checkout'].includes(k)&&cfg.marketing?.[m]?.[k]?.enabled)))return
 const cursor=await kv.get('journeyCursor')
 const list=await kv.list({prefix:'member/',limit:6,...(cursor?{cursor}:{})})
 for(const {name} of list.keys){
 const hash=name.slice(7),person=await unseal(env,name)
 if(!person||await kv.get('cool/'+hash)||await kv.get('remind/'+hash))continue
 const [last]=await sql`SELECT id,created_at,status,details->'lines' AS lines,to_char(min(created_at) over(),'YYYY-MM-DD') AS first,sum((details->>'total')::numeric) over(partition by details->>'market') AS spent,details->>'market' AS market,count(*) over()::int AS n FROM icm_orders WHERE lower(trim(details#>>'{buyer,email}'))=${person.email} AND status<>'Cancelled' ORDER BY created_at DESC LIMIT 1`
 const m=last?.market||person.market,p=cfg.marketing?.[m]
 if(!p||!cfg.activeMarkets.includes(m))continue
 for(const k of Object.keys(presets)){
 if(['cart','checkout'].includes(k))continue
 const r=p[k]
 if(!r?.enabled||!qualifies(k,last?.n||0)||(last?.n||0)<r.orders||Number(last?.spent||0)<r.spend)continue
 if(['stock','drop'].includes(k)&&person.market!==m)continue
 const trigger=event(k,person,last,cfg,m)
 if(!trigger)continue
 const age=(Date.now()-trigger[1])/3600000
 if(!['stock','drop'].includes(k)&&(age<r.hours||age>r.hours+72))continue
 if(['stock','drop'].includes(k)){
 const observed='seen/'+hash+'/'+k+'/'+trigger[0]
 const since=await kv.get(observed)
 if(!since){await kv.put(observed,String(Date.now()),{expirationTtl:31536000});continue}
 if(Date.now()-Number(since)<r.hours*3600000)continue
 }
 const id='flow-'+hash+'-'+k+'-'+trigger[0]
 if(await kv.get(id))continue
 if(!await dispatch({env,hash,person,k,m,r,id,url:origin(env)+'/?market='+m,items:cfg.items,lines:last?.lines,request,origin:origin(env)}))continue
  await kv.put(id,'1',{expirationTtl:31536000})
 await kv.put('cool/'+hash,'1',{expirationTtl:86400})
 break
 }
 }
 if(list.cursor&&!list.list_complete){
 await kv.put('journeyCursor',list.cursor,{expirationTtl:86400})
 await kv.put('frequent','mail',{expirationTtl:86400})
 }else if(cursor)await kv.delete('journeyCursor')
}
async function mailJobs(sql,env){
 const kv=env.ICM_VAULT
 const [{cfg}={}]=await sql`SELECT jsonb_build_object('items',items,'marketing',config->'marketing','activeMarkets',config->'activeMarkets') AS cfg FROM icm_catalog WHERE id=1`
 const cursor=await kv.get('bagCursor'),batch=await kv.list({prefix:'remind/',limit:6,...(cursor?{cursor}:{})})
 for(const {name} of batch.keys){
 const task=await unseal(env,name),hash=name.slice(7)
 if(!task)continue
 const stage=task.stage||'checkout',r=cfg?.marketing?.[task.market]?.[stage]
 if((stage==='cart'&&!r?.enabled)||r&&!r.enabled||cfg?.activeMarkets&&!cfg.activeMarkets.includes(task.market)){await kv.delete(name);continue}
 if(Date.now()-task.at<(r?.hours||1)*3600000||await kv.get('cool/'+hash))continue
 const recipient=await unseal(env,'member/'+hash)
 if(recipient){
 const [order]=await sql`SELECT id FROM icm_orders WHERE lower(details#>>'{buyer,email}')=${recipient.email} AND created_at>=${new Date(task.at-60000).toISOString()}::timestamptz LIMIT 1`
 if(!order){
 const id=crypto.randomUUID()
 if(task.lines?.length)await seal(env,'resume/'+id,{market:task.market,lines:task.lines},604800)
 const url=origin(env)+'/?market='+task.market+(task.lines?.length?'#resume='+id:'')
 if(r){
 if(r.spend||r.orders){
 const [audience]=await sql`SELECT count(*)::int AS n,coalesce(sum((details->>'total')::numeric) FILTER(WHERE details->>'market'=${task.market}),0) AS spend FROM icm_orders WHERE status<>'Cancelled' AND lower(trim(details#>>'{buyer,email}'))=${recipient.email}`
 if(audience.n<r.orders||Number(audience.spend)<r.spend){await kv.delete(name);continue}
 }
 if(!await dispatch({env,hash,person:recipient,k:stage,m:task.market,r,id:'bag-'+hash+'-'+task.at,url,items:cfg.items,lines:task.lines,request,origin:origin(env)}))continue
 }else await send(env,hash,'Your saved bag','Resume shopping within seven days · '+url,'bag-'+hash+'-'+task.at)
 await kv.put('cool/'+hash,'1',{expirationTtl:86400})
 }
 }
 await kv.delete(name)
 }
 if(batch.cursor&&!batch.list_complete)await kv.put('bagCursor',batch.cursor,{expirationTtl:86400})
 else if(cursor)await kv.delete('bagCursor')
 if(cfg){
 const next=await kv.get('followCursor')
 const batch2=await kv.list({prefix:'follow/',limit:4,...(next?{cursor:next}:{})})
 for(const {name} of batch2.keys){
 const hash=name.slice(7),task=await unseal(env,name)
 if(!task||task.due>Date.now()||await kv.get('cool/'+hash))continue
 const {k,m,at,url,lines,id}=task,r=cfg.marketing?.[m]?.[k],person=await unseal(env,'member/'+hash)
 const index=task.index||0,steps=sequence(r||{}),step=steps[index]
 if(r?.enabled&&step&&person&&cfg.activeMarkets?.includes(m)&&!await kv.get('remind/'+hash)){
 const [purchase]=await sql`SELECT id FROM icm_orders WHERE lower(trim(details#>>'{buyer,email}'))=${person.email} AND created_at>=${new Date(at-60000).toISOString()}::timestamptz LIMIT 1`
 if(!purchase){
 const clicked=!!await kv.get('clicked/'+id)
 if((step.condition==='Always'||(step.condition==='Clicked')===clicked)&&await dispatch({env,hash,person,k,m,r:{...r,subject:step.subject,body:step.body||r.body,ab:''},id:'follow-'+id+'-'+index,url,lines,items:cfg.items,request,origin:origin(env)}))await kv.put('cool/'+hash,'1',{expirationTtl:86400})
 const later=steps[index+1]
 if(later){
 await seal(env,name,{...task,index:index+1,due:Date.now()+later.hours*3600000},604800)
 continue
 }
 }
 }
 await kv.delete(name)
 }
 if(batch2.cursor&&!batch2.list_complete)await kv.put('followCursor',batch2.cursor,{expirationTtl:86400})
 else if(next)await kv.delete('followCursor')
 await lifecycle(sql,env,cfg)
 }
 if(!(smtpOn(env)||ready(env,'mail')))return
 const list=await kv.list({prefix:'campaign/',limit:10})
 for(const {name} of list.keys){
 const task=await unseal(env,name)
 if(!task||task.date>Date.now())continue
 const hash=task.remaining.shift()
 await send(env,hash,task.subject,task.text,name.slice(9)+'-'+hash)
 if(!task.remaining.length)await kv.delete(name)
 else await seal(env,name,task,3024000)
 break
 }
}
export async function jobs(sql,env){
 env=await serviceEnv(sql,env)
 const kv=env.ICM_VAULT,errors=[]
 async function run(name,fn){try{await fn()}catch{errors.push(name)}}
 for(const id of spendProviders)if(env.links[id]?.enabled&&env.links[id].ref&&ready(env,id)){
 const key='spend-run/'+id+'/'+new Date().toISOString().slice(0,10)
 await run(id,async()=>{if(!await kv.get(key)){await kv.put(key,'1',{expirationTtl:172800});await spendReport(id,env,request,true)}})
 }
 await run('scheduled publishing',()=>scheduledRelease(sql,env))
 await run('browser alerts',()=>pushBatch(env))
 if(!await kv.get('daily/'+new Date().toISOString().slice(0,10)))await run('backup',async()=>{
 await archive(sql,env)
 await kv.put('daily/'+new Date().toISOString().slice(0,10),'ok',{expirationTtl:172800})
 })
 if((smtpOn(env)||ready(env,'mail'))||ready(env,'twilio'))await run('mail',()=>mailJobs(sql,env))
 if(ready(env,'payments'))await run('payments',async()=>{
 const pending=await sql`SELECT * FROM icm_orders WHERE status='Pending' AND details#>>'{payment,state}'='pending' AND created_at<now()-interval '45 minutes' AND details#>>'{payment,terminal}' IS NULL LIMIT 5`
 const readers=await sql`SELECT * FROM icm_orders WHERE status='Pending' AND details#>>'{payment,terminal}'='true' ORDER BY created_at DESC LIMIT 10`
 for(const sale of readers)await run('terminal',()=>settle(sql,env,stripe,sale))
 for(const o of pending){
 const sid=o.details.payment.session
 if(!sid){await cancelExpired(sql,o);continue}
 const s=await stripe(env,'checkout/sessions/'+encodeURIComponent(sid))
 if(s.status==='expired')await cancelExpired(sql,o)
 else if(s.payment_status==='paid'&&s.amount_total===minor(o.details)&&s.currency===markets[o.details.market].toLowerCase())await recordPaid(sql,env,o,s)
 }
 })
 const addon=activeShipping(env)
 if(addon?.poll)await run('tracking',()=>addon.poll({env,sql,request,update}))
 if(env.AUTO_REFUNDS==='enabled'&&ready(env,'payments'))await run('refunds',async()=>{
 const rows=await sql`SELECT id FROM icm_orders WHERE status IN ('Returned','Cancelled') AND details#>>'{payment,state}'='paid' AND NOT(details ? 'refund') LIMIT 3`
 for(const o of rows)await orderTask(env,sql,{action:'refund',id:o.id})
 })
 if(env.AUTO_SYNC||addon?.poll)await kv.put('frequent','sync',{expirationTtl:172800})
 const channels=(env.AUTO_SYNC||'').split(',').filter(Boolean)
 if(channels.length)await run('sync',async()=>{
 const i=Math.floor(Date.now()/300000)%channels.length
 const [provider,m]=channels[i].split(':')
 const cursor='cursor/'+provider+'/'+m
 const d=await sync(sql,env,provider,m,Number(await kv.get(cursor)||0))
 await kv.put(cursor,String(d.next))
 })
 const state={at:new Date().toISOString(),errors}
 await kv.put('last-run',JSON.stringify(state))
 return state
}
export async function integration(req,env,sql){
 const url=new URL(req.url),route=url.pathname.split('/').pop(),kv=env.ICM_VAULT
 if(route==='comments')return discuss(req,env,sql)
 if(route==='go'&&req.method==='GET'){
 const key=url.searchParams.get('id')
 if(!/^j[a-f0-9]{24}$/.test(key))return json({},404)
 const t=await unseal(env,'touch/'+key)
 if(!t)return json({},404)
 if(t.sample)await kv.put(t.sample,'1',{metadata:{variant:t.variant,at:t.at,clicked:true},expirationTtl:7776000})
 await kv.put('clicked/'+key,'1',{expirationTtl:7776000})
 return new Response(null,{status:302,headers:{location:t.url,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}})
 }
 if(route==='community'&&req.method==='GET'){
 const [row]=await sql`SELECT config#>'{_connections,community}' AS packs FROM icm_catalog WHERE id=1`
 return json((row?.packs||[]).map(p=>p.listing))
 }
 if(route==='unsubscribe'){
 const key=url.searchParams.get('key')
 if(!/^[a-f0-9]{64}$/.test(key))return json({},400)
 if(req.method==='POST'){await kv.put('optout/'+key,'1');await kv.delete('member/'+key);return new Response('Unsubscribed')}
 return new Response('<form method="post"><button>Confirm unsubscribe</button></form>',{headers:{'Content-Type':'text/html','Referrer-Policy':'no-referrer'}})
 }
 if(route==='resume'&&req.method==='POST'){
 if(req.headers.get('origin')!==url.origin||!kv)return json({},403)
 const {id}=await req.json()
 if(!/^[a-f0-9-]{36}$/.test(id))return json({},400)
 const saved=await unseal(env,'resume/'+id)
 return saved?json(saved):json({},404)
 }
 if(route==='paid'&&req.method==='POST'){
 const {id,session}=await req.json()
 const [o]=await sql`SELECT details FROM icm_orders WHERE id::text=${String(id)}`
 if(!o||!equal(o.details.payment?.session,session)||o.details.payment.state!=='paid')return json({confirmed:false})
 return json({confirmed:true,receipt:await receipt(env,id),lines:o.details.lines.map(l=>[l.sku,l.n]),total:o.details.total})
 }
 if(['pay','webhook','remind'].includes(route))env=await serviceEnv(sql,env)
 if(route==='webhook'&&req.method==='POST')return paymentEvent(req,sql,env)
 if(route==='run'&&req.method==='POST'){
 const token=await kv.get('job-token')
 if(!equal(token,req.headers.get('x-icm-job')))return json({},403)
 return json(await jobs(sql,env))
 }
 if(req.method==='POST'&&(req.headers.get('origin')!==url.origin||!req.headers.get('content-type')?.startsWith('application/json')))return json({},403)
 if(route==='event'&&req.method==='POST')return record(req,env,sql,markets)
 if(route==='pay'&&req.method==='POST')return pay(req,sql,env)
 if(route==='remind'&&req.method==='POST')return reminder(req,env)
 const user=await identity(req,env,sql)
 if(user?.role!=='Owner')return json({},403)
 env=await serviceEnv(sql,env)
 if(route==='moderation')return discuss(req,env,sql,true)
 if(route==='overview'&&req.method==='GET'){
 const m=url.searchParams.get('market'),days=Number(url.searchParams.get('days'))
 if(!Object.hasOwn(markets,m)||![7,30,90].includes(days))return json({},400)
 const [r]=await sql`WITH period AS (SELECT status,created_at>=now()-make_interval(days=>${days}) AS recent,(details->>'total')::numeric AS total FROM icm_orders WHERE details->>'market'=${m} AND created_at>=now()-make_interval(days=>${2*days})) SELECT count(*) FILTER(WHERE recent)::int AS orders,count(*) FILTER(WHERE NOT recent)::int AS prevorders,coalesce(sum(total) FILTER(WHERE recent AND status='Delivered'),0) AS sales,coalesce(sum(total) FILTER(WHERE NOT recent AND status='Delivered'),0) AS prevsales FROM period`
 return json(r)
 }
 if(route==='recovery'&&req.method==='GET'){
 const list=await kv.list({prefix:'remind/',limit:20,...(url.searchParams.get('cursor')?{cursor:url.searchParams.get('cursor')}:{})})
 const entries=[]
 for(const {name} of list.keys){
 const t=await unseal(env,name)
 if(t)entries.push({stage:t.stage||'checkout',at:t.at,market:t.market,lines:t.lines})
 }
 return json({entries,cursor:list.list_complete?'':list.cursor})
 }
 if(route==='alerts'&&req.method==='GET')return json({result:await unseal(env,'webpush/result'),queued:!!await kv.get('webpush/batch')})
 if(route==='spend'&&['POST','GET'].includes(req.method)){
 const id=url.searchParams.get('id')
 if(!spendProviders.includes(id)||!ready(env,id))return json({error:'Install, activate and configure this provider.'},409)
 try{return json(await spendReport(id,env,request,req.method==='POST'))}catch{return json({error:'Report unavailable. Check credentials, reporting permissions and account activity.'},502)}
 }
 if(route==='translation-check'&&req.method==='GET'){
 if(!env.TRANSLATE_API_KEY)return json({error:'Save a Google Translate key first.'},409)
 try{
 const result=await request('https://translation.googleapis.com/language/translate/v2/languages?target=en',{headers:{'X-Goog-Api-Key':env.TRANSLATE_API_KEY}})
 const [row]=await sql`SELECT config->'publishing' AS pub FROM icm_catalog WHERE id=1`
 const supported=new Set(result.data.languages.map(x=>x.language))
 return json({supported:(row?.pub?.languages||['en','ar']).filter(x=>supported.has(x)),missing:(row?.pub?.languages||['en','ar']).filter(x=>!supported.has(x))})
 }catch{return json({error:'Check Cloud Translation API, billing and key restrictions.'},502)}
 }
 if(route==='translate'&&req.method==='POST'){
 if(!env.TRANSLATE_API_KEY)return json({error:'Enable Google Translate and save its API key in Marketplace.'},409)
 const {source,target,values}=await req.json()
 const [saved]=await sql`SELECT config->'publishing' AS pub FROM icm_catalog WHERE id=1`
 if(!canTranslate(saved?.pub||{languages:['en','ar']},source,target))return json({error:'Save active languages before translating.'},400)
 if(!Object.hasOwn(languages,source)||!Object.hasOwn(languages,target)||!Array.isArray(values)||values.length>10||values.some(v=>typeof v!=='string')||values.join('').length>30000)return json({error:'Check languages or reduce translation length.'},400)
 try{
 const data=await request('https://translation.googleapis.com/language/translate/v2',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':env.TRANSLATE_API_KEY},body:JSON.stringify({source,target,format:'text',q:values})})
 return json({values:data.data.translations.map(x=>x.translatedText)})
 }catch{return json({error:'Translation failed. Check Google API, billing, language and quota.'},502)}
 }
 if(route==='growth'&&req.method==='GET')return json(await insights(sql,env,url.searchParams.get('market'),request,url.searchParams.get('cursor')))
 if(route==='reader'&&req.method==='GET'){
 if(!ready(env,'payments'))return json({enabled:false})
 const pending=await sql`SELECT id,details->>'market' AS market,details->>'total' AS total FROM icm_orders WHERE status='Pending' AND details#>>'{payment,terminal}'='true' ORDER BY created_at ASC LIMIT 100`
 return json({enabled:true,pending})
 }
 if(route==='visits'&&req.method==='GET')return visits(env)
 if(route==='shipping'&&req.method==='GET')return json({payments:ready(env,'payments'),invoice:ready(env,'invoice'),shipping:activeShipping(env)?.id||'manual'})
 if(req.method==='GET')return json({...publicState(env,requirements),missing:Object.fromEntries(Object.entries(requirements).map(([name,keys])=>[name,name==="backups"||env.links[name]?.enabled?keys.filter(k=>!env[k]):[]])),archives:kv?(await kv.list({prefix:'backup/'})).keys.map(x=>x.name).reverse():[],last:kv?await kv.get('last-run','json'):null,campaigns:kv?(await kv.list({prefix:'campaign/'})).keys.map(x=>x.name):[]})
 if(req.method!=='POST')return json({},405)
 const input=await req.json(),action=input.action
 try{
 let result
 if(['member','schedule','cancelCampaign'].includes(action)&&!(smtpOn(env)||ready(env,'mail'))&&!(action==='member'&&ready(env,'twilio')))return json({},403)
 if(action==='reader'&&ready(env,'payments'))result=await terminal(sql,env,stripe,input)
 else if(action==='configure')result=await configure({env,sql,input,requirements,request})
 else if(action==='initialize'){
 if(!await kv.get('job-token'))await kv.put('job-token',crypto.randomUUID()+crypto.randomUUID())
 result=await jobs(sql,env)
 }
 else if(action==='download'&&/^backup\/[0-9TZ:.-]+$/.test(input.key))result=await unseal(env,input.key)
 else if(action==='snapshot')result=await archive(sql,env,true)
 else if(['review','restore'].includes(action))result=await review(sql,env,input.key,action==='restore',input.rev)
 else if(action==='sync')result=await sync(sql,env,input.provider,input.market,input.start)
 else if(action==='member')result=await subscribe(env,input,sql)
 else if(action==='schedule')result=await schedule(env,input)
 else if(action==='cancelCampaign'&&/^campaign\/[a-f0-9-]{36}$/.test(input.key)){await kv.delete(input.key);result={message:'Cancelled'}}
 else if(['refund','invoice','export','xml'].includes(action)||shipping.some(p=>p.actions.includes(action)))result=await orderTask(env,sql,input)
 else return json({},400)
 if(!['review','export','tracking'].includes(action))await log(sql,user,'Integration · '+action+(action==='configure'?' · '+input.provider+' · '+input.mode:''))
 return json(result)
 }catch(e){return json({error:e instanceof SyntaxError?'Check provider configuration':String(e.message).slice(0,140)},400)}
}
