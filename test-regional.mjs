import assert from 'node:assert/strict'
import {canTranslate,guardLanguages,utcTime,wallTime,stamp} from './regional.mjs'
import {publishing,defaults,visible} from './publishing.mjs'
import {settings} from './commerce.mjs'
import {storefront} from './live/catalog.mjs'
const c=publishing(defaults())
const d={...c.docs[0],title:'Hello',body:'A',status:'Published'}
const ar={...d,id:'arabic',title:'مرحبا',lang:'ar',sourceStamp:stamp(d)}
const all=publishing({...c,docs:[d,ar]})
const off=publishing({...all,languages:['ar'],defaultLanguage:'ar',timeZone:'Asia/Riyadh'})
guardLanguages(all,off)
assert.throws(()=>guardLanguages(all,{...off,docs:[ar]}))
assert.throws(()=>publishing({...off,languages:[]}))
assert.throws(()=>publishing({...off,auto:['en']}))
assert.throws(()=>publishing({...c,timeZone:'bad'}))
assert(!canTranslate(off,'en','ar')&&!canTranslate(off,'ar','ar'))
assert(canTranslate(all,'ar','en'))
assert.equal(visible(off,'ar')[0].title,ar.title)
assert.equal(visible(publishing({...off,languages:['ar','en']}),'en')[0].title,'Hello')
assert.notEqual(stamp({...d,body:'B'}),ar.sourceStamp)
assert.equal(utcTime('2027-01-01T00:00',off.timeZone),'2026-12-31T21:00:00.000Z')
assert.equal(wallTime('2026-12-31T21:00:00Z',off.timeZone),'2027-01-01T00:00')
assert.throws(()=>utcTime('2026-03-08T02:30','America/New_York'))
const cfg=settings({defaultMarket:'SA',publishing:off})
const shop=JSON.parse(storefront(new URL('https://example.org/?lang=en'),[],'@@DATA@@',cfg).body)
assert.equal(shop.market,'SA')
assert.equal(shop.brandInfo.lang,'ar')
assert.equal(shop.ar,true)
console.log('Active language, defaults, draft preservation, RTL, region and timezone passed')
import {discuss} from './discussion.mjs'
import {chooseSubject} from './growth.mjs'
const kv=new Map()
const env={ADMIN_KEY:'x'.repeat(40),ICM_VAULT:{get:k=>kv.get(k),put:(k,v)=>kv.set(k,v),delete:k=>kv.delete(k),list:({prefix})=>({keys:[...kv.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name})),list_complete:true})}}
const pub={...c,docs:[{...d,kind:'post',comments:true}]}
const send=async(body,owner=false)=>await discuss(new Request('https://local.test/api/integrations/comments?post='+d.id,body?{method:'POST',headers:{Origin:'https://local.test','Content-Type':'application/json'},body:JSON.stringify(body)}:{}),env,async()=>[{pub}],owner)
assert.equal((await send({name:'Guest',text:'Thanks'})).status,200)
assert.equal((await (await send()).json()).entries.length,0)
const {key}= (await (await send(null,true)).json()).entries[0]
await send({action:'approve',key},true)
assert.equal((await (await send()).json()).entries[0].text,'Thanks')
await send({action:'delete',key},true)
assert.equal((await (await send()).json()).entries.length,0)
const sample=Array.from({length:200},(_,i)=>({metadata:{at:1,variant:i<100?'A':'B',clicked:i<10}}))
assert.equal(chooseSubject(sample),'A')
assert.equal(chooseSubject(sample.slice(1)),'')
assert.equal(chooseSubject(sample,1000),'')
console.log('Moderation and subject experiment passed')
