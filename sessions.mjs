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
export async function authorized(req,env,sql){
 if(req.headers.has('authorization'))return validKey(req,env.ADMIN_KEY)
 if(req.method!=='GET'&&!sameOrigin(req))return false
 if(req.headers.get('sec-fetch-site')==='cross-site')return false
 const token=read(req)
 if(!env.ADMIN_KEY||!token||!/^[a-f0-9]{64}$/.test(token))return false
 const hash=await digest(token,env.ADMIN_KEY)
 const rows=await sql`SELECT 1 FROM icm_sessions WHERE token_hash=${hash} AND expires_at>now()`
 return rows.length===1
}
export async function session(req,env,sql){
 const reply=(n,extra={})=>Response.json({ok:n===200},{status:n,headers:{'Cache-Control':'private, no-store',...extra}})
 if(req.method==='GET')return reply(await authorized(req,env,sql)?200:401)
 if(!sameOrigin(req))return reply(403)
 const prev=await digest(read(req)||'',env.ADMIN_KEY)
 if(req.method==='DELETE'){
  await sql`DELETE FROM icm_sessions WHERE token_hash=${prev}`
  return reply(200,{'Set-Cookie':cookie('',0)})
 }
 if(req.method!=='POST')return reply(405)
 if(!validKey(req,env.ADMIN_KEY))return reply(401)
 const token=hex(crypto.getRandomValues(new Uint8Array(32)))
 const hash=await digest(token,env.ADMIN_KEY)
 await sql`WITH cleanup AS (DELETE FROM icm_sessions WHERE expires_at<=now() OR token_hash=${prev})
 INSERT INTO icm_sessions(token_hash,expires_at) VALUES (${hash},now()+interval '7 days')`
 return reply(200,{'Set-Cookie':cookie(token,life)})
}
