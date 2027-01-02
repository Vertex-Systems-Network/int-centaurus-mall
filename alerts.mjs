import {seal,unseal,sign} from './vault.mjs'
const encode=data=>btoa(String.fromCharCode(...new Uint8Array(data))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
const bytes=x=>new TextEncoder().encode(x)
const json=x=>encode(bytes(JSON.stringify(x)))
export const sw=`
self.addEventListener('push',e=>e.waitUntil((async()=>{
 let a={}
 try {a=await (await fetch('/api/alerts/latest',{cache:'no-store'})).json()}catch{}
 await self.registration.showNotification(a.title||'Store update',{body:a.body||'Visit the store for the latest updates.',icon:'/store-icon',tag:'store-update',data:a.path||'/'})
})()))
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 const u=new URL(e.notification.data,self.location.origin)
 if(u.origin===self.location.origin)e.waitUntil(clients.openWindow(u.href))
})
`
export async function keypair(env){
 let k=await unseal(env,'webpush/key')
 if(!k){
 const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify'])
 k={public:encode(await crypto.subtle.exportKey('raw',pair.publicKey)),private:await crypto.subtle.exportKey('jwk',pair.privateKey)}
 await seal(env,'webpush/key',k)
 }
 return k
}
export async function subscription(req,env,sql){
 const kv=env.ICM_VAULT,url=new URL(req.url)
 const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
 if(!kv)return reply({},404)
 if(url.pathname==='/api/alerts/latest'&&req.method==='GET')return reply(await unseal(env,'webpush/latest')||{})
 if(req.method!=='POST'||req.headers.get('origin')!==url.origin||!req.headers.get('content-type')?.startsWith('application/json'))return reply({},403)
 const {endpoint,remove}=await req.json()
 if(typeof endpoint!=='string'||endpoint.length>2048||!/^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\/[a-zA-Z0-9_:/%.~=-]+$/.test(endpoint))return reply({error:'Unsupported push provider'},400)
 const key='subscriber/'+await sign(env.ADMIN_KEY,endpoint)
 if(remove)await kv.delete(key)
 else{
 const [r]=await sql`SELECT config#>>'{publishing,alerts}' AS active FROM icm_catalog WHERE id=1`
 if(r?.active!=='true')return reply({},404)
 await seal(env,key,{endpoint},31536000)
 }
 return reply({ok:true})
}
export async function changed(env,prev,cfg,rows,site){
 if(!env.ICM_VAULT||!cfg?.publishing?.alerts)return
 const c=cfg.publishing,old=prev.config?.publishing
 await keypair(env)
 if(!old?.alerts)return
 const before=new Map((prev.items||[]).map(x=>[x.sku,x]))
 const fingerprint=r=>JSON.stringify([r.status,r.title,r.image,r.description,Object.keys(r.prices).sort().map(m=>[m,r.prices[m].price,r.prices[m].sale])])
 const products=rows.filter(r=>r.status==='Active'&&r.image&&(!before.has(r.sku)||fingerprint(r)!==fingerprint(before.get(r.sku))))
 const docs=c.docs.filter(d=>d.status==='Published'&&c.languages.includes(d.lang)&&!old.docs.some(x=>x.id===d.id&&x.status===d.status&&x.title===d.title&&x.body===d.body&&x.image===d.image))
 if(!docs.length&&!products.length)return
 const d=docs[0],r=products[0]||rows.find(x=>x.sku===d?.sku)
 const path=d&&d.kind!=='product'?'/'+c.paths[d.kind]+'/'+d.slug+'?lang='+d.lang:r?'/'+c.paths.product+'/'+encodeURIComponent(r.handle||r.sku)+'?lang='+(d?.lang||'en'):'/'
 const update={title:cfg.name||'Store update',body:(d?.title||r?.title||'Updates')+(docs.length+products.length>1?' + '+(docs.length+products.length-1):''),path,site}
 await seal(env,'webpush/latest',update)
 await seal(env,'webpush/batch',{site,cursor:'',sent:0,failed:0},86400)
 await env.ICM_VAULT.put('frequent','notifications',{expirationTtl:86400})
}
export async function pushBatch(env){
 const kv=env.ICM_VAULT,b=await unseal(env,'webpush/batch')
 if(!b)return
 const k=await keypair(env)
 const key=await crypto.subtle.importKey('jwk',k.private,{name:'ECDSA',namedCurve:'P-256'},false,['sign'])
 const part=await kv.list({prefix:'subscriber/',limit:10,...(b.cursor?{cursor:b.cursor}:{})})
 for(const {name} of part.keys){
 try{
 const {endpoint}=await unseal(env,name)
 const data=json({typ:'JWT',alg:'ES256'})+'.'+json({aud:new URL(endpoint).origin,exp:Math.floor(Date.now()/1000)+3600,sub:b.site})
 const signature=encode(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,bytes(data)))
 const res=await fetch(endpoint,{method:'POST',headers:{TTL:'86400',Authorization:'vapid t='+data+'.'+signature+', k='+k.public},redirect:'error',signal:AbortSignal.timeout(7000)})
 if(res.status===404||res.status===410)await kv.delete(name)
 if(res.ok)b.sent++;else b.failed++
 }catch{b.failed++}
 }
 if(part.list_complete||!part.cursor){await kv.delete('webpush/batch');await seal(env,'webpush/result',{sent:b.sent,failed:b.failed,at:new Date().toISOString()})}
 else await seal(env,'webpush/batch',{...b,cursor:part.cursor},86400)
}
