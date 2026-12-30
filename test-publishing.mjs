import assert from 'node:assert/strict'
import {renew} from './drive-renew.mjs'
import {smtp} from './smtp.mjs'
import {subscription,changed,pushBatch} from './alerts.mjs'
import {unseal} from './vault.mjs'
import {defaults,publishing,sourceProduct} from './publishing.mjs'
import {campaignLibrary} from './marketing.mjs'
import {settings} from './commerce.mjs'
import {storefront} from './live/catalog.mjs'
import {editorial} from './editorial.mjs'
const map=new Map(),kv={put:async(k,v)=>map.set(k,v),get:async k=>map.get(k),delete:async k=>map.delete(k),list:async({prefix})=>({keys:[...map.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name})),list_complete:true})}
const env={ADMIN_KEY:'X'.repeat(40),ICM_VAULT:kv,DRIVE_OAUTH_SECRET:'fake'}
const site='https://example.org',req=new Request(site+'/api/drive'),sql=async()=>[{links:{renewal:{enabled:true}}}]
const mock=globalThis.fetch
try{
 const id='client',owner={hash:'one'}
 const start=await renew(req,env,sql,{id,action:'authorize'},owner)
 const state=new URL(start.url).searchParams.get('state')
 const data={id,state,code:'mock',action:'exchange'}
 await assert.rejects(()=>renew(req,env,sql,data,{hash:'two'}))
 globalThis.fetch=async(url,opt)=>Response.json(opt.body.has('code')?{access_token:'first',refresh_token:'long',expires_in:3600}:{access_token:'next',expires_in:3600})
 const grant=await renew(req,env,sql,data,owner)
 assert.equal(grant.token,'first')
 assert.ok(!JSON.stringify(grant).includes('long'))
 await assert.rejects(()=>renew(req,env,sql,data,owner))
 const restore=await renew(req,env,sql,{id,action:'restore',force:true},{hash:'new-session'})
 assert.equal(restore.token,'next')
 const c=defaults()
 assert.equal(c.docs.length,9)
 assert.equal(editorial(new URL(site+'/pages/contact'),{},c),undefined)
 assert.throws(()=>publishing({...c,paths:{...c.paths,post:'api'}}))
 const campaigns=campaignLibrary(['AE','SA','KW','OM','QA','BH'])
 assert.equal(settings({campaigns}).campaigns.filter(x=>!x.enabled).length,114)
 const row={sku:'ABC',title:'Shirt',status:'Active',image:site+'/x',prices:{AE:{price:10,stock:1}}}
 const v={...sourceProduct(row),lang:'fr',title:'Chemise',body:'Article',status:'Published',id:'fr-shirt'}
 const p=publishing({...c,alerts:true,languages:['en','ar','fr'],docs:[...c.docs,v]})
 const html=storefront(new URL(site+'/products/ABC?lang=fr'),[row],'@@DATA@@',settings({publishing:p})).body
 assert.ok(html.includes('Chemise')&&!html.includes('bracketed')&&!html.includes('Privacy policy'))
 const post={...c.docs[0],status:'Published',body:'Hello'}
 await changed(env,{config:{publishing:p},items:[]},{publishing:{...p,docs:[post]}},[],site)
 assert.ok(await unseal(env,'webpush/key'))
 const sub=new Request(site+'/api/alerts/subscribe',{method:'POST',headers:{origin:site,'Content-Type':'application/json'},body:JSON.stringify({endpoint:'https://fcm.googleapis.com/fcm/send/fake'})})
 assert.ok((await subscription(sub,env,async()=>[{active:'true'}])).ok)
 globalThis.fetch=async(url,o)=>{assert.ok(o.headers.Authorization.startsWith('vapid t='));return new Response(null,{status:201})}
 await pushBatch(env)
 assert.equal((await unseal(env,'webpush/result')).sent,1)
}finally{globalThis.fetch=mock}
for(const port of ['465','587']){
 const lines=[]
 function socket(){
 const responses=port==='587'&&!lines.length?['220','250','220']:['220','250','334','334','235','250','250','354','250','221'].slice(lines.length?1:0)
 return {readable:new ReadableStream({start(c){c.enqueue(new TextEncoder().encode(responses.map(n=>n+' OK\r\n').join('')))}}),writable:new WritableStream({write(v){lines.push(new TextDecoder().decode(v))}}),startTls:socket,close:async()=>{}}
 }
 await smtp({SMTP_HOST:'smtp.example.org',SMTP_PORT:port,SMTP_USER:'test',SMTP_PASSWORD:'fake',SMTP_FROM:'sender@example.org'},'test@example.org','Test','Body','<p>Body</p>',socket)
 assert.ok(lines.join('').includes('multipart/alternative'))
 if(port==='587')assert.ok(lines[1].includes('STARTTLS'))
}
console.log('Offline renewal, draft isolation, translated SKU, alerts and simulated SMTP passed')
