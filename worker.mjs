import {neon} from '@neondatabase/serverless'
import {settings,orders} from './commerce.mjs'
import {validate} from './shared.mjs'
export async function handle(req,env,sql){
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
 const enc=new TextEncoder(),expected=enc.encode('Bearer '+env.ADMIN_KEY),actual=enc.encode(req.headers.get('authorization')||'')
 if(!env.ADMIN_KEY||env.ADMIN_KEY.length<32||expected.length!==actual.length||!crypto.subtle.timingSafeEqual(expected,actual))return reply({},401)
 if(new URL(req.url).pathname==='/api/orders')return orders(req,sql,'orders')
 if(req.method==='GET'){const [d]=await sql`SELECT rev,config,items AS rows FROM icm_catalog WHERE id=1`;return d?reply(d):reply({},503)}
 if(req.method!=='PUT')return reply({},405)
 const raw=await req.text()
 if(raw.length>2000200)return reply({},413)
 let body
 try{body=JSON.parse(raw);validate(body.rows);if(!Number.isInteger(body.rev))throw Error()}catch{return reply({},400)}
 let cfg
 try{cfg=body.config?settings(body.config):null}catch(e){return reply({error:e.message},400)}
 const [d]=await sql`UPDATE icm_catalog SET config=COALESCE(${cfg?JSON.stringify(cfg):null}::jsonb,config),items=${JSON.stringify(body.rows)}::jsonb,rev=rev+1,updated_at=now() WHERE id=1 AND rev=${body.rev} RETURNING rev`
 return d?reply(d):reply({},409)
}
export default {async fetch(req,env){
 try{return await handle(req,env,neon(env.DATABASE_URL))}catch{return new Response('Unavailable',{status:503})}
}}
