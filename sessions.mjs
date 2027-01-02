import {renew} from './drive-renew.mjs'
const name='__Host-icm_session'
const life=7*86400
const enc=new TextEncoder()
const cookie=(token,ttl)=>name+'='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+ttl
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
const digest=async(token,key)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(token+':'+key))))
const read=req=>(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1)
const sameOrigin=req=>req.headers.get('origin')===new URL(req.url).origin
function validKey(req,key){
 const a=enc.encode(req.headers.get('Authorization')||''),b=enc.encode('Bearer '+key)
 return !!key&&key.length>=32&&a.length===b.length&&crypto.subtle.timingSafeEqual(a,b)
}
async function ready(sql){
 const [r]=await sql`SELECT to_regclass('icm_staff') IS NOT NULL AND to_regclass('icm_activity') IS NOT NULL AND (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='icm_sessions' AND column_name IN ('staff_id','drive'))=2 AS enabled`
 return r?.enabled===true
}
const driveName='__Host-icm_drive'
const driveCookie=(value,seconds)=>driveName+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+Math.floor(seconds)
export async function identity(req,env,sql){
 if(req.headers.has('authorization'))return validKey(req,env.ADMIN_KEY)?{name:'Owner',role:'Owner'}:null
 if(req.method!=='GET'&&!sameOrigin(req)||req.headers.get('sec-fetch-site')==='cross-site')return null
 const token=read(req)
 if(!env.ADMIN_KEY||!token||!/^[a-f0-9]{64}$/.test(token))return null
 const hash=await digest(token,env.ADMIN_KEY)
 const [row]=await sql`SELECT to_jsonb(s)->>'staff_id' AS staff_id FROM icm_sessions s WHERE token_hash=${hash} AND expires_at>now()`
 if(row?.staff_id){
 const [person]=await sql`SELECT name,role FROM icm_staff WHERE id=${row.staff_id}::uuid AND enabled`
 if(!person)return null
 const [store]=await sql`SELECT config#>'{business,permissions}' AS permissions FROM icm_catalog WHERE id=1`
 const custom=store?.permissions?.find(p=>p.id===row.staff_id)
 return {...person,hash,actions:custom?.actions??(person.role==='Fulfillment'?['fulfillment','ship','status']:[])}
 }
 if(!row)return null
 return {name:row.name??'Owner',role:row.role??'Owner',hash}
}
export async function authorized(req,env,sql){return !!await identity(req,env,sql)}
export async function log(sql,user,action){
 if(!await ready(sql))return
 await sql`INSERT INTO icm_activity(actor,action) VALUES (${user.role==='Owner'?'Owner':user.name+' · '+user.role},${action})`
}
export async function manage(req,env,sql,user){
 const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private,no-store'}})
 if(user.role!=='Owner')return reply({},403)
 const path=new URL(req.url).pathname
 if(path==='/api/drive'){
 if(!user.hash||!sameOrigin(req)||req.method!=='POST')return reply({},403)
 const data=await req.json()
 const dbMode=await ready(sql)
 const cookieReply=(data,value='',seconds=0)=>Response.json(data,{headers:{'Cache-Control':'private,no-store','Set-Cookie':driveCookie(value,seconds)}})
 if(data.action==='clear'){
 if(env.ICM_VAULT){
 const [store]=await sql`SELECT config->>'driveClient' AS client FROM icm_catalog WHERE id=1`
 if(store?.client)await env.ICM_VAULT.delete('drive-owner/'+store.client)
 }
 if(dbMode)await sql`UPDATE icm_sessions SET drive=NULL WHERE token_hash=${user.hash}`
 await log(sql,user,'Drive session disconnected')
 return cookieReply({ok:true})
 }
 const [row]=await sql`SELECT to_jsonb(s)->'drive' AS drive,c.config->>'driveClient' AS client FROM icm_sessions s CROSS JOIN icm_catalog c WHERE c.id=1 AND s.token_hash=${user.hash}`
 if(!row?.client||data.id!==row.client)return reply({error:'Save your Drive client ID first.'},409)
 if(['restore','authorize','exchange'].includes(data.action)){
 try{
 const result=await renew(req,env,sql,data,user)
 if(result)return reply(result)
 if(data.action!=='restore')return reply({error:'Enable Drive renewal in Marketplace first.'},400)
 }catch{return reply({error:'Drive renewal unavailable. Check setup or retry.'},503)}
 }
 const key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode('icm-drive-v1:'+env.ADMIN_KEY+':'+read(req))),'AES-GCM',false,['encrypt','decrypt'])
 const crypt=iv=>({name:'AES-GCM',iv,additionalData:enc.encode(row.client)})
 if(data.action==='restore'){
 if(!dbMode){
 const raw=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(driveName+'='))
 if(!raw)return reply({connected:false})
 try{
 const buf=Uint8Array.from(atob(raw.slice(driveName.length+1)),x=>x.charCodeAt(0))
 const decoded=await crypto.subtle.decrypt(crypt(buf.slice(0,12)),key,buf.slice(12))
 const {token,until}=JSON.parse(new TextDecoder().decode(decoded))
 return until>Date.now()?reply({connected:true,token,until}):cookieReply({connected:false})
 }catch{return cookieReply({connected:false})}
 }
 const d=row.drive
 if(!d||d.id!==row.client||d.until<=Date.now())return reply({connected:false})
 const raw=await crypto.subtle.decrypt(crypt(Uint8Array.from(d.iv)),key,Uint8Array.from(d.payload))
 return reply({connected:true,token:new TextDecoder().decode(raw),until:d.until})
 }
 if(data.action!=='save'||typeof data.token!=='string'||!data.token||data.token.length>4096||!Number.isFinite(data.seconds)||data.seconds<=0)return reply({},400)
 const iv=crypto.getRandomValues(new Uint8Array(12)),until=Date.now()+Math.min(3600,data.seconds)*1000
 if(!dbMode){
 const cipher=await crypto.subtle.encrypt(crypt(iv),key,enc.encode(JSON.stringify({token:data.token,until})))
 const value=btoa(String.fromCharCode(...iv,...new Uint8Array(cipher)))
 if(value.length>3800)return reply({error:'Drive session too large'},413)
 return cookieReply({until},value,Math.min(3600,data.seconds))
 }
 const payload=new Uint8Array(await crypto.subtle.encrypt(crypt(iv),key,enc.encode(data.token)))
 const d={id:row.client,iv:Array.from(iv),until,payload:Array.from(payload)}
 await sql`UPDATE icm_sessions SET drive=${JSON.stringify(d)}::jsonb WHERE token_hash=${user.hash}`
 await log(sql,user,'Drive session connected')
 return reply({until})
 }
 if(!await ready(sql))return reply({error:'Staff access and activity history are waiting for the database migration.'},503)
 if(req.method==='GET'){
 const people=await sql`SELECT id,name,role,enabled,created_at FROM icm_staff ORDER BY created_at DESC`
 const offset=Number(new URL(req.url).searchParams.get('offset')||0)
 if(!Number.isSafeInteger(offset)||offset<0)return reply({},400)
 const events=await sql`SELECT actor,action,created_at FROM icm_activity ORDER BY id DESC LIMIT 100 OFFSET ${offset}`
 return reply({people,events})
 }
 if(req.method!=='POST')return reply({},405)
 const input=await req.json()
 if(input.action==='create'){
 const name=String(input.name??'').trim()
 if(!name||name.length>70||!['Viewer','Fulfillment'].includes(input.role))return reply({error:'Check name and role'},400)
 const key='staff_'+hex(crypto.getRandomValues(new Uint8Array(32)))
 const hash=await digest(key,env.ADMIN_KEY)
 await sql`INSERT INTO icm_staff(id,name,role,key_hash) VALUES (${crypto.randomUUID()},${name},${input.role},${hash})`
 await log(sql,user,'Created '+input.role+' · '+name)
 return reply({key})
 }
 if(input.action==='disable'){
 const [old]=await sql`WITH disabled AS (UPDATE icm_staff SET enabled=false WHERE id::text=${input.id} AND enabled RETURNING id,name), cleared AS (DELETE FROM icm_sessions WHERE staff_id IN (SELECT id FROM disabled)) SELECT name FROM disabled`
 if(!old)return reply({},404)
 await log(sql,user,'Disabled staff · '+old.name)
 return reply({ok:true})
 }
 return reply({},400)
}
export async function session(req,env,sql){
 const reply=(n,extra={})=>Response.json({ok:n===200},{status:n,headers:{'Cache-Control':'private, no-store',...extra}})
 if(req.method==='GET'){
 const user=await identity(req,env,sql)
 return user?Response.json({ok:true,name:user.name,role:user.role,actions:user.actions},{headers:{'Cache-Control':'private,no-store'}}):reply(401)
 }
 if(!sameOrigin(req))return reply(403)
 const prev=await digest(read(req)||'',env.ADMIN_KEY)
 if(req.method==='DELETE'){
  await sql`DELETE FROM icm_sessions WHERE token_hash=${prev}`
  const response=reply(200,{'Set-Cookie':cookie('',0)})
  response.headers.append('Set-Cookie',driveCookie('',0))
  return response
 }
 if(req.method!=='POST')return reply(405)
 const dbMode=await ready(sql)
 let staff=null
 if(!validKey(req,env.ADMIN_KEY)){
 const value=req.headers.get('Authorization')||''
 if(!dbMode||!env.ADMIN_KEY||!/^Bearer staff_[0-9a-f]{64}$/.test(value))return reply(401)
 const keyHash=await digest(value.slice(7),env.ADMIN_KEY)
 ;[staff]=await sql`SELECT id,role,name FROM icm_staff WHERE enabled AND key_hash=${keyHash}`
 if(!staff)return reply(401)
 }
 const token=hex(crypto.getRandomValues(new Uint8Array(32)))
 const hash=await digest(token,env.ADMIN_KEY)
 if(!dbMode)await sql`WITH cleanup AS (DELETE FROM icm_sessions WHERE expires_at<=now() OR token_hash=${prev})
 INSERT INTO icm_sessions(token_hash,expires_at) VALUES (${hash},now()+interval '7 days')`
 else await sql`WITH cleanup AS (DELETE FROM icm_sessions WHERE expires_at<=now() OR token_hash=${prev})
 INSERT INTO icm_sessions(token_hash,expires_at,staff_id) VALUES (${hash},now()+interval '7 days',${staff?.id??null})`
 await log(sql,staff||{role:'Owner'},'Signed in')
 return reply(200,{'Set-Cookie':cookie(token,life)})
}
