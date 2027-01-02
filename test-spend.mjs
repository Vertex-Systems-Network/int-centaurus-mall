import assert from 'node:assert/strict'
import {period,readSpend,report} from './addons/spend.mjs'
const now=Date.parse('2027-01-03T11:00:00Z')
assert.deepEqual(period(now),{since:'2026-12-04',until:'2027-01-02'})
const cfg={ADS_CUSTOMER_ID:'123',ADS_MANAGER_ID:'-',META_AD_ACCOUNT:'345',TIKTOK_ADVERTISER_ID:'678'}
const mock=async(url,opts)=>{
 if(url.includes('facebook.com')){
 assert(url.includes('/act_345/insights?'))
 return {data:[{spend:'19.25',account_currency:'AED'}]}
 }
 if(url.includes('/token'))return {access_token:'demo'}
 if(url.includes('googleads.')){
 assert(JSON.parse(opts.body).query.includes('cost_micros'))
 return {results:[{customer:{currencyCode:'USD'},metrics:{costMicros:'2200000'}}]}
 }
 if(url.includes('tiktok.com')){
 assert(url.includes('advertiser_id=678'))
 return {code:0,data:{list:[{metrics:{spend:'11',currency:'SAR'}}]}}
 }
 throw Error('Not expected')
}
for(const [id,value] of Object.entries({googleSpend:2.2,tiktokSpend:11,metaSpend:19.25})){
 const data=await readSpend(id,cfg,mock,now)
 assert.equal(data.amount,value)
 assert.equal(data.until,'2027-01-02')
 await assert.rejects(readSpend(id,cfg,async()=>({}),now))
 await assert.rejects(report(id,{links:{}},mock,true))
}
const cache=new Map(),env={...cfg,links:{metaSpend:{enabled:true,ref:'test'}},ICM_VAULT:{get:key=>cache.get(key),put:(key,v)=>cache.set(key,v)},ADMIN_KEY:'x'.repeat(40)}
await report('metaSpend',env,mock,true)
assert.equal((await report('metaSpend',env,null)).amount,19.25)
env.links.metaSpend.ref='other'
assert.equal((await report('metaSpend',env,null)).pending,true)
console.log('Three simulated ad reports, cache isolation, invalid responses and activation passed')
