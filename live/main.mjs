import {handle} from '../worker.mjs'
import {neon} from '@neondatabase/serverless'
import html from './index.html'
import shop from './shop.html'
import {storefront} from './catalog.mjs'
export default {async fetch(request,env){
 const {pathname}=new URL(request.url)
 const headers={'Content-Type':'text/html;charset=UTF-8','Cache-Control':'no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; img-src https: data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}
 if(pathname==='/admin'||pathname==='/admin/')return new Response(html,{headers:{...headers,'X-Robots-Tag':'noindex'}})
 if(pathname==='/'||pathname.startsWith('/products/')){
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405})
  try{
   const sql=neon(env.DATABASE_URL)
   const [d]=await sql`SELECT items FROM icm_catalog WHERE id=1`
   const result=storefront(new URL(request.url),d.items,shop)
   return new Response(request.method==='HEAD'?null:result.body,{headers,status:result.status})
  }catch{return new Response('Store temporarily unavailable. Please retry shortly.',{status:503,headers})}
 }
 if(pathname!=='/api/catalog')return new Response('Not found',{status:404})
 try{return await handle(request,env,neon(env.DATABASE_URL))}catch{return Response.json({error:'Service unavailable'},{status:503})}
}}
