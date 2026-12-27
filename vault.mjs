const enc=new TextEncoder(),dec=new TextDecoder()
const encode=x=>enc.encode(x)
export const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('')
export async function sign(secret,text){
 const key=await crypto.subtle.importKey('raw',encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 return hex(await crypto.subtle.sign('HMAC',key,encode(text)))
}
export function equal(a,b){
 return typeof a==='string'&&typeof b==='string'&&a.length>0&&encode(a).length===encode(b).length&&crypto.subtle.timingSafeEqual(encode(a),encode(b))
}
async function encryption(env){
 if(!env.ADMIN_KEY||env.ADMIN_KEY.length<32)throw Error('Missing encryption key')
 return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',encode('icm:archive:v1:'+env.ADMIN_KEY)),'AES-GCM',false,['encrypt','decrypt'])
}
export async function seal(env,key,data,ttl){
 const iv=crypto.getRandomValues(new Uint8Array(12)),plain=encode(JSON.stringify(data))
 if(plain.length>22000000)throw Error('Archive requires a larger storage plan')
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encode(key)},await encryption(env),plain)
 const blob=new Uint8Array(12+encrypted.byteLength);blob.set(iv);blob.set(new Uint8Array(encrypted),12)
 await env.ICM_VAULT.put(key,blob,ttl?{expirationTtl:ttl}:{})
}
export async function unseal(env,key){
 const bytes=await env.ICM_VAULT.get(key,'arrayBuffer')
 if(!bytes)return null
 const buf=new Uint8Array(bytes)
 const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12),additionalData:encode(key)},await encryption(env),buf.slice(12))
 return JSON.parse(dec.decode(data))
}
export async function archive(sql,env,manual=false){
 const now=new Date().toISOString(),key='backup/'+(manual?now:now.slice(0,10))
 if(!manual&&await env.ICM_VAULT.get(key,'arrayBuffer'))return
 const [snapshot]=await sql`SELECT (SELECT to_jsonb(c) FROM icm_catalog c WHERE id=1) AS catalog,
 (SELECT coalesce(jsonb_agg(o),'[]') FROM icm_orders o) AS orders,
 (SELECT coalesce(jsonb_agg(to_jsonb(s)-'key_hash'),'[]') FROM icm_staff s) AS staff,
 (SELECT coalesce(jsonb_agg(a),'[]') FROM icm_activity a) AS activity`
 delete snapshot.catalog.config._connections
 await seal(env,key,{...snapshot,at:now,v:1},14*86400)
 return {key,orders:snapshot.orders.length,products:snapshot.catalog.items.length}
}
export async function review(sql,env,key,restore,rev){
 if(!/^backup\/[0-9TZ:.-]+$/.test(key))throw Error('Invalid backup')
 const state=await unseal(env,key)
 if(!state||state.v!==1)throw Error('Backup unavailable')
 if(!restore)return {at:state.at,orders:state.orders.length,products:state.catalog.items.length,events:state.activity.length}
 const [live]=await sql`SELECT rev FROM icm_catalog WHERE id=1`
 if(live.rev!==rev)throw Error('Refresh catalogue before restore')
 await archive(sql,env,true)
 // Add missing product records only. Never rewind sold stock, permissions or payment state.
 const [result]=await sql`UPDATE icm_catalog c SET items=c.items||COALESCE((SELECT jsonb_agg(x || '{"status":"Draft","prices":{},"handle":"","aliases":[]}'::jsonb) FROM jsonb_array_elements(${JSON.stringify(state.catalog.items)}::jsonb) x WHERE NOT EXISTS(SELECT 1 FROM jsonb_array_elements(c.items) y WHERE lower(y->>'sku')=lower(x->>'sku') OR y->>'handle'=x->>'sku' OR (y->'aliases') ? (x->>'sku'))),'[]'::jsonb),rev=rev+1,updated_at=now() WHERE id=1 AND rev=${rev} AND jsonb_array_length(items)+${state.catalog.items.length}<=2000 RETURNING rev`
 if(!result)throw Error('Catalogue changed or would exceed safe capacity')
 return result
}
