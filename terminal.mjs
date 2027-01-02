import {orders} from './commerce.mjs'
import {signals} from './operations.mjs'
import {markets,digits} from './shared.mjs'
const post=(data)=>new Request('https://internal/orders',{method:'POST',body:JSON.stringify(data)})
const amount=d=>Math.round(d.total*10**digits(d.market))
export async function risk(stripe,env,id){
 if(!id)return {}
 try{
 const p=await stripe(env,'payment_intents/'+encodeURIComponent(id)+'?expand[]=latest_charge')
 const r=p.latest_charge?.outcome
 if(!r?.risk_level)return {}
 return {radar:{level:r.risk_level,score:r.risk_score??null}}
 }catch{return {}}
}
export async function settle(sql,env,stripe,o,cancel=false){
 const d=o.details,p=d.payment
 if(!p?.terminal)throw Error('Not a terminal order')
 if(o.status!=='Pending')return {status:o.status}
 const path='payment_intents/'+encodeURIComponent(p.intent)
 let result=await stripe(env,path)
 if(result.id!==p.intent||result.metadata?.order!==o.id||result.currency!==markets[d.market].toLowerCase()||result.amount!==amount(d))throw Error('Verify the payment reference and total in Stripe.')
 if(cancel&&!['succeeded','canceled'].includes(result.status))result=await stripe(env,path+'/cancel',{},'stop-'+o.id)
 if(result.status==='canceled'){
 const r=await orders(post({id:o.id,status:'Cancelled'}),sql,'expire')
 if(!r.ok)throw Error('Reload and check order status')
 return {status:'Cancelled'}
 }
 if(result.status!=='succeeded')return {status:result.status}
 if(result.amount_received!==amount(d))throw Error('Check captured amount with Stripe')
 const [cfg]=await sql`SELECT config FROM icm_catalog WHERE id=1`
 const next={...d,payment:{...p,state:'paid'},work:signals(d,'Delivered',cfg.config),history:[...d.history||[],{status:'Terminal payment received',at:new Date().toISOString()}]}
 const [ok]=await sql`UPDATE icm_orders SET details=${JSON.stringify(next)}::jsonb,status='Delivered',updated_at=now() WHERE id=${o.id} AND status='Pending' AND details=${JSON.stringify(d)}::jsonb RETURNING id`
 if(!ok)throw Error('Reload and verify payment status')
 return {status:'Delivered'}
}
export async function terminal(sql,env,stripe,input){
 const {id,reader}=input
 if(!/^[0-9a-f-]{36}$/.test(id))throw Error('Check order ID')
 const [existing]=await sql`SELECT * FROM icm_orders WHERE id::text=${id}`
 if(existing)return settle(sql,env,stripe,existing,input.mode==='cancel')
 if(input.mode!=='start'||!/^tmr_[a-zA-Z0-9]+$/.test(reader))throw Error('Check the Stripe reader ID')
 const order={id,market:input.market,lines:input.lines,pos:true,buyer:input.buyer}
 const quote=await orders(post(order),sql,'deskQuote')
 if(!quote.ok)throw Error('Check market and available inventory')
 const d=await quote.json()
 if(d.total!==input.total||!amount(d))throw Error('Recalculate this sale')
 const device=await stripe(env,'terminal/readers/'+reader)
 if(device.status!=='online'||device.action?.status==='in_progress')throw Error('Reader busy or offline')
 const intent=await stripe(env,'payment_intents',{amount:String(amount(d)),currency:markets[d.market].toLowerCase(),'payment_method_types[]':'card_present',capture_method:'automatic','metadata[order]':id},'pos-'+id)
 const saved=await orders(post({...order,total:d.total,intent:intent.id,reader}),sql,'terminal')
 if(!saved.ok)throw Error('Order changed. Check pending terminals before trying again.')
 await env.ICM_VAULT?.put('frequent','payment',{expirationTtl:86400})
 try{
 await stripe(env,'terminal/readers/'+reader+'/process_payment_intent',{payment_intent:intent.id},'read-'+id)
 return {status:'Awaiting card'}
 }catch{return {status:'Check reader and refresh. Cancel if no payment started.'}}
}
