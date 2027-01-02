import assert from 'node:assert/strict'
import {markets,legacy,digits,rtl} from './world.mjs'
import {settings,quote} from './commerce.mjs'
import {languages,publishing,defaults,formatArticle} from './publishing.mjs'
import {storefront} from './live/catalog.mjs'
import {rateTable,convert} from './exchange.mjs'
import zones from './zones.json' with {type:'json'}
assert.deepEqual(settings().activeMarkets,legacy)
for(const timeZone of zones)publishing({...defaults(),timeZone})
for(const lang of Object.keys(languages))publishing({...defaults(),defaultLanguage:lang,languages:[lang]})
assert(rtl('he')&&rtl('pa-Arab')&&!rtl('ja'))
assert.equal(digits('JP'),0)
assert.equal(digits('KW'),3)
const activeMarkets=Object.keys(markets)
const cfg=settings({email:'sales@example.org',privacy:'https://example.org/privacy',returns:'https://example.org/returns',shippingPolicy:'https://example.org/shipping',defaultMarket:'PK',activeMarkets,shipping:Object.fromEntries(activeMarkets.map(x=>[x,1]))})
for(const market of activeMarkets){
 if(markets[market]==='XXX')continue
 const row={sku:'a',image:'https://example.org/1',title:'Test',status:'Active',prices:{[market]:{price:20,stock:5}}}
 assert.equal(quote({market,lines:[['a',1]]},[row],cfg).total,21)
 const out=JSON.parse(storefront(new URL('https://example.org/?market='+market),[row],'@@DATA@@',cfg).body)
 assert.equal(out.brandInfo.codes[market],markets[market])
}
const table=rateTable({result:'success',base_code:'USD',rates:{USD:1,JPY:151},time_last_update_unix:1})
assert.equal(convert(2,'US','JP',table),302)
assert.throws(()=>convert(2,'US','PK',table))
assert(!formatArticle('[Test](javascript:bad)').includes('<a'))
assert(formatArticle('![alt](https://example.org/p)').includes('<img'))
console.log(Object.keys(languages).length,'languages',zones.length,'zones',activeMarkets.length,'regions passed')
