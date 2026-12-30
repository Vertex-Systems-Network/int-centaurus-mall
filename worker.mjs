import {guardLanguages} from './regional.mjs'
import {changed,keypair} from './alerts.mjs'
import {grant} from './access.mjs'
import {desk} from './desk.mjs'
import {rateTable} from './exchange.mjs'
import {identity,manage,log} from './sessions.mjs'
import {neon} from '@neondatabase/serverless'
import {settings,orders} from './commerce.mjs'
import {validate} from './shared.mjs'
export async function handle(req,env,sql){
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
 const user=await identity(req,env,sql)
 if(!user)return reply({},401)
 const path=new URL(req.url).pathname
 if(path==='/api/drive'||path==='/api/team')return manage(req,env,sql,user)
 if(path==='/api/grant')return grant(req,sql,env,user)
 if(path==='/api/launcher'){
 if(user.role!=='Owner'||req.method!=='GET')return reply({},403)
 const u=new URL(req.url)
 const [r]=await sql`SELECT config#>'{ops,apps}' AS apps FROM icm_catalog WHERE id=1`
 const app=r?.apps?.find(x=>x.enabled&&x.name===u.searchParams.get('name')&&x.market===u.searchParams.get('market'))
 if(!app)return reply({},404)
 const url=new URL(app.url)
 if(url.protocol!=='https:'||url.origin===u.origin)return reply({},403)
 return new Response('<!doctype html><iframe title="Hosted application" referrerpolicy="no-referrer" sandbox="allow-scripts" src="'+url.href.replaceAll('&','&amp;').replaceAll('"','&quot;')+'" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe>',{headers:{'Content-Type':'text/html;charset=UTF-8','Referrer-Policy':'no-referrer','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; frame-ancestors 'self'; sandbox allow-scripts; style-src 'unsafe-inline'; frame-src "+url.origin}})
 }
 if(path==='/api/desk'&&user.role==='Owner')return desk(req,sql,user)
 if(path==='/api/deskQuote'&&user.role==='Owner'&&req.method==='POST')return orders(req,sql,'deskQuote')
 if(['/api/desk','/api/deskQuote'].includes(path))return reply({},403)
 if(path==='/api/manual'&&user.role==='Owner'&&req.method==='POST'){
 const res=await orders(req,sql,'manual',env)
 if(res.ok)await log(sql,user,'Created manual order')
 return res
 }
 if(path==='/api/orders'){
 const data=req.method==='POST'?await req.clone().json().catch(()=>null):null
 const write=req.method!=='GET'&&data?.action!=='search'
 if(user.role!=='Owner'){
 if(new URL(req.url).searchParams.get('view')==='business'||String(data?.view)==='business')return reply({},403)
 if(write){
 const action=data?.action||'status'
 if(data?.action==='status'||!user.actions?.includes(action)||!['status','ship','fulfillment','address'].includes(action))return reply({error:'Permission denied'},403)
 }
 }
 const res=await orders(req,sql,'orders',env)
 if(res.ok&&write)await log(sql,user,'Order '+String(data.id).slice(0,8)+' · '+(data.action||data.status))
 return res
 }
 if(user.role!=='Owner')return reply({},403)
 if(req.method==='GET'&&new URL(req.url).searchParams.get('view')==='rates'){
 try{
 const res=await fetch('https://open.er-api.com/v6/latest/USD',{signal:AbortSignal.timeout(9000),cf:{cacheTtl:21600,cacheEverything:true}})
 if(!res.ok)throw Error()
 return reply(rateTable(await res.json()))
 }catch{return reply({error:'Exchange rates unavailable. Try later or enter prices manually.'},503)}
 }
 if(req.method==='GET'){const [d]=await sql`SELECT rev,config-'_connections' AS config,items AS rows FROM icm_catalog WHERE id=1`;return d?reply(d):reply({},503)}
 if(req.method!=='PUT')return reply({},405)
 const raw=await req.text()
 if(raw.length>2000200)return reply({},413)
 let body
 try{body=JSON.parse(raw);validate(body.rows);if(!Number.isInteger(body.rev))throw Error()}catch{return reply({},400)}
 let cfg
 try{cfg=body.config?settings(body.config):null}catch(e){return reply({error:e.message},400)}
 const [prev]=await sql`SELECT config,items FROM icm_catalog WHERE id=1 AND rev=${body.rev}`
 if(!prev)return reply({},409)
 if(cfg)try{
 guardLanguages(settings(prev.config).publishing,cfg.publishing)
 for(const r of body.rows){
 const lang=r.sourceLang||'en'
 if(!cfg.publishing.languages.includes(lang)&&!prev.items?.some(v=>v.sku===r.sku&&(v.sourceLang||'en')===lang)&&r.sourceLang)throw Error('Choose an active product language')
 }
 }catch(e){return reply({error:e.message},400)}
 if(cfg?.publishing?.alerts){
 if(!env.ICM_VAULT)return reply({error:'Connect private storage for browser alerts.'},400)
 await keypair(env)
 }
 const links=structuredClone(prev.config._connections)
 if(cfg&&links?.grants)links.grants=links.grants.filter(g=>{
 const match=x=>x.name===g.name&&x.market===g.market&&x.enabled
 const next=cfg.ops[g.kind]?.find(match),old=prev.config.ops?.[g.kind]?.find(match)
 return old&&next&&JSON.stringify(settings(prev.config).ops[g.kind].find(match))===JSON.stringify(next)
 })
 const [d]=await sql`UPDATE icm_catalog SET config=COALESCE(${cfg?JSON.stringify(cfg):null}::jsonb,config) || CASE WHEN config ? '_connections' THEN jsonb_build_object('_connections',${JSON.stringify(links||{})}::jsonb) ELSE '{}'::jsonb END,items=${JSON.stringify(body.rows)}::jsonb,rev=rev+1,updated_at=now() WHERE id=1 AND rev=${body.rev} AND coalesce(config->'_connections','{}'::jsonb)=${JSON.stringify(prev.config._connections||{})}::jsonb RETURNING rev`
 if(d&&env.ICM_VAULT&&[...body.rows,...cfg?.publishing?.docs||[]].some(x=>x.publishAt))await env.ICM_VAULT.put('frequent','scheduled',{expirationTtl:172800})
 if(d&&cfg?.publishing?.alerts)await changed(env,prev,cfg,body.rows,new URL(req.url).origin)
 if(d&&prev.config?.publishing?.alerts&&cfg&&!cfg.publishing.alerts)await env.ICM_VAULT?.delete('webpush/batch')
 if(d)await log(sql,user,'Saved catalogue · revision '+d.rev)
 return d?reply(d):reply({},409)
}
export default {async fetch(req,env){
 try{return await handle(req,env,neon(env.DATABASE_URL))}catch{return new Response('Unavailable',{status:503})}
}}
