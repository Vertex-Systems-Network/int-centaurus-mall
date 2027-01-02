import {sequence} from './marketing.mjs'
import {smtp,smtpOn} from './smtp.mjs'
import {sign,seal,unseal} from './vault.mjs'
import {markets} from './shared.mjs'
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function forecast(rows){
 // Predict the next 90 days using historical neighbours at a 90-day holdout.
 const day=86400000,now=Date.now(),groups=new Map()
 for(const row of rows){
 const arr=groups.get(row.email)||[]
 arr.push({age:(now-Date.parse(row.created_at))/day,total:Number(row.total)})
 groups.set(row.email,arr)
 }
 const features=(a,t)=>{const b=a.filter(x=>x.age>=t);return [Math.min(...b.map(x=>x.age))-t,b.length,b.reduce((s,x)=>s+x.total,0)]}
 const train=[...groups.values()].map(a=>[features(a,90),features(a.filter(x=>x.age<90),0)]).filter(([x])=>x[1])
 return [...groups].map(([email,a])=>{
 const f=features(a,0),neighbors=train.map(([x,y])=>[x.reduce((v,n,i)=>v+(Math.log1p(n)-Math.log1p(f[i]))**2,0),y]).sort((a,b)=>a[0]-b[0]).slice(0,12)
 const avg=fn=>neighbors.reduce((s,[,y])=>s+fn(y),0)/neighbors.length
 return {email,days:Math.floor(f[0]),orders:f[1],spent:f[2],probability:neighbors.length>=5?Math.round(avg(y=>Number(y[1]>0))*100):null,value:neighbors.length>=5?f[2]+avg(y=>y[2]):null}
 })
}
export function event(k,person,last,cfg,m){
 const now=new Date(),today=now.toISOString().slice(5,10)
 if(k==='birthday'||k==='anniversary'){
 const d=k==='birthday'?person.birthday:String(last?.first||'').slice(5,10)
 if(!d||today!==d||k==='anniversary'&&String(last.first).startsWith(String(now.getUTCFullYear())))return
 return [now.getUTCFullYear(),Date.parse(now.toISOString().slice(0,10))]
 }
 if(['stock','drop'].includes(k)){
 const item=cfg.items?.find(i=>i.sku===person.watch&&i.status==='Active'),p=item?.prices[m]
 if(!p?.stock||!(k==='stock'?person.stock===0:(p.sale??p.price)<person.price))return
 return [person.watchAt,person.watchAt]
 }
 if(k==='welcome'?last:!last||last.status!=='Delivered')return
 return [last?.id||person.at,last?Date.parse(last.created_at):person.at]
}
export function picks(items,m,r,person,lines,k){
 const used=new Set((lines||[]).map(l=>l.sku||l[0]))
 const categories=new Set(items.filter(i=>used.has(i.sku)).map(i=>i.category))
 const target=['stock','drop'].includes(k)?person.watch:r.sku
 return items.filter(i=>i.status==='Active'&&i.prices[m]?.stock&&(target?i.sku===target:!used.has(i.sku))).sort((a,b)=>Number(categories.has(b.category))-Number(categories.has(a.category))).slice(0,3).map(i=>i.title+' · '+(i.prices[m].sale??i.prices[m].price)+' '+markets[m]).join('\n')
}
export async function dispatch({env,hash,person,k,m,r,id,url,items,lines,request,origin}){
 const kv=env.ICM_VAULT
 r={blocks:['Message','Offer','Recommendations','Button'],channel:'Email',...r}
 if(await kv.get('optout/'+hash)||!await kv.get('member/'+hash))return false
 if(r.channel==='Email'&&!smtpOn(env)&&(!env.RESEND_API_KEY||!env.MAIL_FROM)||r.channel==='SMS'&&env.TWILIO_SMS_FROM==='-'||r.channel==='WhatsApp'&&env.TWILIO_WA_FROM==='-')return false
 if(r.channel!=='Email'&&(!person.phone||!person.channels?.includes(r.channel)||!env.TWILIO_ACCOUNT_SID||!env.TWILIO_AUTH_TOKEN||!(r.channel==='SMS'?env.TWILIO_SMS_FROM:env.TWILIO_WA_FROM&&env.TWILIO_WA_TEMPLATE)))return false
 const key='j'+(await sign(env.ADMIN_KEY,id)).slice(0,24)
 let variant=r.ab&&parseInt(key[1],16)%2?'B':'A',sample=''
 if(r.ab&&r.autoWinner&&r.channel==='Email'){
 const prefix='ab/'+(await sign(env.ADMIN_KEY,JSON.stringify([m,k,r.subject,r.ab,r.body]))).slice(0,24)+'/'
 const chosen=await kv.get('winner/'+prefix)
 if(chosen)variant=chosen
 else{
 const winner=chooseSubject((await kv.list({prefix,limit:1000})).keys)
 if(winner){variant=winner;await kv.put('winner/'+prefix,winner,{expirationTtl:7776000})}
 else sample=prefix+key
 }
 }
 const subject=variant==='B'?r.ab:r.subject
 if(await kv.get('touch/'+key))return true
 const code=r.private?'J'+(await sign(env.ADMIN_KEY,'offer/'+id)).slice(0,24).toUpperCase():r.code
 const rec=picks(items||[],m,r,person,lines,k)
 if((r.sku||['stock','drop','cross'].includes(k))&&!rec)return false
 const link=origin+'/api/integrations/go?id='+key,stop=origin+'/api/integrations/unsubscribe?key='+hash
 const parts={Message:r.body,Offer:r.percent?code+' · '+r.percent+'% off'+(r.min?' · minimum '+r.min+' '+markets[m]:'')+(r.private?' · 7 days':''):'',Recommendations:rec,Button:link}
 const text=r.blocks.map(b=>parts[b]).filter(Boolean).join('\n\n')+'\n\nUnsubscribe · '+stop
 const html='<div style="max-width:560px;margin:auto;padding:24px;background:#faf7ef;color:#143d30;font:16px/1.6 Arial"><h2>'+escape(subject)+'</h2>'+r.blocks.map(b=>b==='Button'?'<p><a style="display:inline-block;background:'+(r.color||'#123f2c')+';color:white;padding:12px 20px" href="'+escape(link)+'">'+escape(r.cta||'Visit store')+'</a></p>':parts[b]?'<p style="white-space:pre-line">'+escape(parts[b])+'</p>':'').join('')+'<a href="'+escape(stop)+'">Unsubscribe</a></div>'
 if(r.private&&r.percent)await seal(env,'offer/'+code,{market:m,flow:k,email:person.email,prefix:r.code,percent:r.percent,min:r.min},604800)
 const dest=new URL(url);dest.searchParams.set('utm_campaign',key)
 let provider
 if(r.channel==='Email'&&smtpOn(env))await smtp(env,person.email,subject,text,html)
 else if(r.channel==='Email')provider=(await request('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':id},body:JSON.stringify({from:env.MAIL_FROM,to:[person.email],subject,text,html})})).id
 else{
 const wa=r.channel==='WhatsApp',sid=env.TWILIO_ACCOUNT_SID
 provider=(await request('https://api.twilio.com/2010-04-01/Accounts/'+sid+'/Messages.json',{method:'POST',headers:{Authorization:'Basic '+btoa(sid+':'+env.TWILIO_AUTH_TOKEN)},body:new URLSearchParams(wa?{From:'whatsapp:'+env.TWILIO_WA_FROM,To:'whatsapp:'+person.phone,ContentSid:env.TWILIO_WA_TEMPLATE,ContentVariables:JSON.stringify({'1':subject,'2':r.body.replace(/\s+/g,' '),'3':parts.Offer||'Visit store','4':link,'5':stop})}:{From:env.TWILIO_SMS_FROM,To:person.phone,Body:subject+'\n'+text})})).sid
 }
 const first=sequence(r)[0]
 if(first&&!id.startsWith('follow-')){
 await seal(env,'follow/'+hash,{at:Date.now(),due:Date.now()+first.hours*3600000,k,m,url,lines,id:key},604800)
 }
 if(sample)await kv.put(sample,'1',{metadata:{variant,at:Date.now(),clicked:false},expirationTtl:7776000})
 await seal(env,'touch/'+key,{sample,market:m,flow:k,variant,channel:r.channel,provider,url:dest.href,code:r.percent?code:'',at:Date.now()},7776000)
 return true
}
export async function insights(sql,env,m,request,cursor){
 const rows=await sql`SELECT lower(trim(details#>>'{buyer,email}')) AS email,created_at,details->>'total' AS total,details->>'journey' AS journey,details->>'code' AS code FROM icm_orders WHERE status='Delivered' AND details->>'market'=${m} ORDER BY created_at DESC LIMIT 3000`
 const kv=env.ICM_VAULT,list=await kv.list({prefix:'touch/',limit:12,...(cursor?{cursor}:{})}),metrics={}
 for(const {name} of list.keys){
 const t=await unseal(env,name)
 if(t?.market!==m)continue
 const key=name.slice(6),label=t.flow+' · '+t.variant+' · '+t.channel
 const a=metrics[label]??={flow:t.flow,sent:0,delivered:0,clicked:0,orders:0,revenue:0,unknown:0}
 a.sent++
 if(await kv.get('clicked/'+key))a.clicked++
 const sales=rows.filter(o=>o.journey===key||!o.journey&&/^J[A-F0-9]{24}$/.test(t.code)&&o.code?.split(',').includes(t.code))
 a.orders+=sales.length;a.revenue+=sales.reduce((s,o)=>s+Number(o.total),0)
 try{
 if(t.channel!=='Email'||!t.provider||!env.RESEND_API_KEY){a.unknown++;continue}
 const info=await request('https://api.resend.com/emails/'+encodeURIComponent(t.provider),{headers:{Authorization:'Bearer '+env.RESEND_API_KEY}})
 if(['delivered','opened','clicked'].includes(info.last_event))a.delivered++
 else if(!info.last_event)a.unknown++
 }catch{a.unknown++}
 }
 return {people:forecast(rows.filter(x=>x.email)),metrics,cursor:list.list_complete?'':list.cursor,sms:!!(env.TWILIO_SMS_FROM!=='-'&&env.TWILIO_SMS_FROM&&env.TWILIO_ACCOUNT_SID&&env.TWILIO_AUTH_TOKEN),wa:!!(env.TWILIO_WA_FROM!=='-'&&env.TWILIO_WA_FROM&&env.TWILIO_WA_TEMPLATE&&env.TWILIO_ACCOUNT_SID&&env.TWILIO_AUTH_TOKEN)}
}

export function chooseSubject(sample,now=Date.now()){
 const mature=sample.filter(x=>x.metadata?.at<=now-86400000)
 const scores=['A','B'].map(v=>{
 const sends=mature.filter(x=>x.metadata.variant===v)
 return sends.length>=100?sends.filter(x=>x.metadata.clicked).length/sends.length:null
 })
 if(scores.includes(null)||Math.abs(scores[0]-scores[1])<0.02)return ''
 return scores[0]>scores[1]?'A':'B'
}
