import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {timingSafeEqual} from 'node:crypto'
import {handle} from './worker.mjs'
crypto.subtle.timingSafeEqual=timingSafeEqual
const db=new PGlite()
await db.exec(readFileSync('schema.sql','utf8'))
const sql=async (parts,...params)=>(await db.query(parts.reduce((s,x,i)=>s+'$'+i+x),params)).rows
let env={ADMIN_KEY:'X'.repeat(40)}
const call=(method,body,auth=true)=>handle(new Request('https://example.org/api/catalog',{method,body:JSON.stringify(body),headers:auth?{Authorization:'Bearer '+env.ADMIN_KEY}:{}}),env,sql)
assert.equal((await call('GET',undefined,false)).status,401)
let a={rev:0,rows:[{title:'QA',arabic:'منزل',sku:'QA1',brand:'',variant:'',category:'Home',description:'',arDescription:'',status:'Draft',image:'',prices:{KW:{price:3.405,sale:null,stock:4}}}]}
assert.equal((await call('PUT',a)).status,200)
assert.equal((await call('PUT',a)).status,409)
assert.deepEqual(await (await call('GET')).json(),{...a,rev:1})
assert.equal((await call('PUT',{rev:1,rows:a.rows.concat(a.rows)})).status,400)
const enriched={...a.rows[0],family:"QA1",collections:["Gifts"],gallery:["https://example.com/b.webp"]}
assert.equal((await call("PUT",{rev:1,rows:[enriched]})).status,200)
assert.deepEqual((await (await call("GET")).json()).rows,[enriched])
for(const invalid of [{gallery:["file:///bad"]},{collections:["A","a"]},{family:"!!!"}])assert.equal((await call("PUT",{rev:2,rows:[{...enriched,...invalid}]})).status,400)
await db.close()
console.log('Postgres read, write, stale revision, validation and missing key passed.')
