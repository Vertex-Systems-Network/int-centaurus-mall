import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {createServer} from 'node:http'
import {timingSafeEqual} from 'node:crypto'
crypto.subtle.timingSafeEqual=timingSafeEqual
const db=new PGlite()
await db.exec(readFileSync('schema.sql','utf8'))
globalThis.sql=async (parts,...params)=>(await db.query(parts.reduce((s,x,i)=>s+'$'+i+x),params)).rows
const src=readFileSync('live/main.mjs','utf8').replace("import {neon} from '@neondatabase/serverless'",'const neon=()=>globalThis.sql')
const files={}
for(const n of fs.readdirSync('node_modules/flag-icons/flags/4x3').filter(n=>/^[a-z]{2}\.svg$/.test(n)).map(n=>n.slice(0,2)))files['/flags/'+n+'.svg']=fs.readFileSync('node_modules/flag-icons/flags/4x3/'+n+'.svg','utf8')
import fs from 'node:fs'
const root='react/.output/public/'
for(let n of fs.readdirSync(root,{recursive:true}))if(fs.statSync(root+n).isFile())files['/admin/'+n]=fs.readFileSync(root+n,'utf8')
const built=await build({stdin:{contents:src.replace("import assets from 'react-assets'",()=>'const assets='+JSON.stringify(files)),resolveDir:process.cwd()+'/live'},bundle:true,external:['cloudflare:sockets'],format:'esm',loader:{'.html':'text'},write:false})
const worker=(await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))).default
const data=new Map()
const kv={put:async(k,v,o)=>data.set(k,{v,metadata:o?.metadata}),get:async(k,t)=>t==='json'?JSON.parse(data.get(k)?.v||'null'):data.get(k)?.v??null,delete:async k=>data.delete(k),list:async({prefix})=>({list_complete:true,keys:[...data].filter(([name])=>name.startsWith(prefix)).map(([name,item])=>({name,metadata:item.metadata}))})}
createServer(async(req,res)=>{
 let body='';for await (let c of req)body+=c

 let r=await worker.fetch(new Request('http://127.0.0.1:7123'+req.url,{method:req.method,headers:req.headers,body:body||undefined}),{ICM_VAULT:kv,ADMIN_KEY:'x'.repeat(40)})
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
}).listen(7123,'127.0.0.1')
