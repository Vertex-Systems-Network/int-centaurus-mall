import {handle} from '../worker.mjs'
import {neon} from '@neondatabase/serverless'
import html from './index.html'
export default {async fetch(request,env){
 const {pathname}=new URL(request.url)
 const headers={'Content-Type':'text/html;charset=UTF-8','Cache-Control':'no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; img-src https: data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}
 if(pathname==='/'||pathname==='/admin'||pathname==='/admin/')return new Response(html,{headers})
 if(pathname!=='/api/catalog')return new Response('Not found',{status:404})
 try{return await handle(request,env,neon(env.DATABASE_URL))}catch{return Response.json({error:'Service unavailable'},{status:503})}
}}
