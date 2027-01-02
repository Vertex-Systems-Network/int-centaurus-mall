import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {storefront,publicItems} from './live/catalog.mjs'
const page=readFileSync('live/shop.html','utf8')
const product={title:'Amber',arabic:'عطر',description:'Floral',arDescription:'زهور',sku:'A1',status:'Active',image:'https://example.org/a',prices:{AE:{price:110,sale:95,stock:4},KW:{price:9.125,sale:null,stock:0}},seoTitle:'Perfume',seoDescription:'Fragrance',supplierCost:20}
const rows=[product,{...product,sku:'B1',status:'Draft',title:'hidden1'},{...product,status:'Archived',sku:'C1',title:'hidden2'}]
const render=path=>storefront(new URL(path,'https://example.org'),rows,page)
assert.equal(publicItems(rows,'AE',false).length,1)
assert.equal(publicItems(rows,'SA',false).length,0)
assert.equal(publicItems(rows,'KW',true)[0].title,'عطر')
assert.equal(publicItems(rows,'KW',true)[0].price,9.125)
assert.equal(render('/products/B1').status,404)
assert.equal(render('/products/A1?market=OM').status,404)
const {body}=render('/products/A1')
assert.ok(body.includes('<title>Perfume</title>'))
assert.doesNotMatch(body,/hidden1|hidden2|supplierCost|9\.125/)
product.title='</script><script>bad()'
assert.ok(!render('/').body.includes(product.title))
console.log('Storefront projection and metadata passed')
import {defaults,safeLink,section} from './design.mjs'
import {settings} from './commerce.mjs'
const theme=defaults(), hidden=section()
hidden.visible=false
hidden.title[0]='secret_block'
theme.sections.push(hidden)
theme.pages.push({image:'',slug:'about',title:['About',''],copy:['Published page',''],area:'Header',visible:true})
const draft=structuredClone(theme)
draft.pages[0].copy[0]='secret_draft'
const view={scope:'Products',market:'AE',q:'secret_query',sort:'Title',level:'All',status:'',size:10,columns:['Price'],name:'Saved'}
const cfg=settings({theme,themeDraft:draft,previousTheme:draft,views:[view]})
assert.deepEqual(settings(cfg).views,[view])
assert.throws(()=>settings({views:[{...view,market:'invalid'}]}))
assert.throws(()=>safeLink('javascript:alert(1)'))
const custom=storefront(new URL('https://example.org/pages/about'),rows,page,cfg)
assert.equal(custom.status,200)
assert.match(custom.body,/Published page/)
assert.doesNotMatch(custom.body,/secret_block|secret_draft|secret_query/)
cfg.theme.pages[0].visible=false
assert.equal(storefront(new URL('https://example.org/pages/about'),rows,page,cfg).status,404)
import {rateTable,convert} from './exchange.mjs'
import {demoStore} from './react/app/demo.mjs'
import {validate} from './shared.mjs'
import {quote} from './commerce.mjs'
const sample=demoStore()('catalog')
validate(sample.rows)
assert.equal(sample.rows.length,10)
const restricted=settings({...sample.config,activeMarkets:['AE']})
assert.throws(()=>settings({...restricted,activeMarkets:[]}))
assert.throws(()=>settings({...restricted,activeMarkets:['AE','ZZ']}))
assert.throws(()=>quote({market:'KW',lines:[['DEMO-102',1]]},sample.rows,restricted),/closed/)
const filtered=storefront(new URL('https://example.org/?market=KW'),sample.rows,page,restricted)
assert.ok(filtered.body.includes('"market":"AE"'))
assert.ok(!filtered.body.includes('Kuwaiti Dinar'))
const fx=rateTable({base_code:'USD',time_last_update_unix:1,result:'success',rates:{AED:3,SAR:4,KWD:.31,QAR:3.64,BHD:.37,OMR:.38}})
assert.equal(convert(100,'AE','KW',fx),10.333)
assert.equal(convert(100,'AE','SA',fx),133.33)
assert.throws(()=>rateTable({}))
console.log('Demo, active currencies and exchange rounding passed')
const link='https://example.org/test.webp'
const files=settings({media:[link],mediaMeta:{[link]:{name:'Product',bytes:200}}})
assert.deepEqual(settings(files).mediaMeta,files.mediaMeta)
assert.throws(()=>settings({media:[link],mediaMeta:{[link]:{name:'',bytes:12}}}))
assert.deepEqual(settings({...files,media:[]}).mediaMeta,{})
const scoped={code:'PAIR',market:'AE',type:'Percent',value:50,min:0,minQty:2,skus:['DEMO-102'],enabled:true}
const couponConfig=rule=>settings({...sample.config,deals:[{...scoped,...rule}]})
const calc=(rule={},n=2)=>quote({market:'AE',code:'PAIR',lines:[['DEMO-102',n],['DEMO-103',2]]},structuredClone(sample.rows),couponConfig(rule))
assert.equal(calc().discount,20)
assert.equal(calc({type:'Fixed',value:999}).discount,40)
assert.equal(calc({type:'Shipping',value:0}).discount,2)
assert.throws(()=>calc({},1),/unavailable/)
assert.throws(()=>calc({start:'2099-01-01'}),/unavailable/)
assert.throws(()=>calc({skus:['UNKNOWN']}),/unavailable/)
assert.throws(()=>couponConfig({start:'2028-03-01',expiry:'2028-02-29'}))
assert.throws(()=>couponConfig({start:'2028-02-31'}))
console.log('Scheduled and SKU-scoped coupon checks passed')
const automatic=settings({...sample.config,deals:[{...scoped,code:'AUTO',automatic:true},{...scoped,code:'LOW',value:20,automatic:true},{...scoped,code:'MANUAL',value:15}]})
const autoQuote=code=>quote({market:'AE',code,lines:[['DEMO-102',2]]},structuredClone(sample.rows),automatic)
assert.equal(autoQuote('').discount,20)
assert.equal(autoQuote('manual').discount,6)
assert.equal(autoQuote('').code,'AUTO')
console.log('Automatic offers and manual override passed')

const metaCfg=settings({media:[product.image],mediaMeta:{[product.image]:{name:'Amber',alt:'Amber jar',arAlt:'عطر ذهبي',caption:'Amber & gold'}}})
const optimized={...product,arSeoTitle:'عطر ذهبي',arSeoDescription:'عطر الورد',tags:['Floral']}
assert.throws(()=>validate([{...optimized,tags:['Rose','rose']}]))
assert.throws(()=>settings({media:[link],mediaMeta:{[link]:{name:'Product',alt:'a'.repeat(161)}}}))
const localized=storefront(new URL('https://example.org/products/A1?lang=ar'),[optimized],page,metaCfg)
assert.ok(localized.body.includes('<title>عطر ذهبي</title>'))
assert.ok(localized.body.includes('"alts":["عطر ذهبي"]'))
assert.ok(!localized.body.includes('"tags":["Floral"]'))

import {allocated,move,reconcile,matches,sitemap} from './advanced.mjs'
const tracked={stock:9,locations:[{name:'Shop',qty:4},{name:'Warehouse',qty:4}]}
move(tracked,-6,'Checkout')
assert.equal(allocated(tracked),3)
assert.equal(tracked.stock,3)
move(tracked,6,'Returned')
assert.equal(tracked.stock,9)
assert.equal(tracked.movements.length,2)
const rule={name:'Flowers',field:'tags',op:'is',value:'Floral',more:[{field:'brand',op:'is',value:'XYZ'}]}
assert.equal(matches(optimized,rule,'AE'),false)
assert.equal(matches(optimized,{...rule,mode:'Any'},'AE'),true)
assert.throws(()=>settings({rules:[{...rule,more:[{field:'bad'}]}]}))
const changedLink=reconcile([{...optimized,handle:'new-link'}],[{...optimized,handle:'old-link'}])
assert.deepEqual(changedLink[0].aliases,['old-link'])
assert.ok(sitemap(new URL('https://example.org'),changedLink,settings()).includes('/products/new-link'))
assert.throws(()=>validate([{...optimized,handle:'invalid/slug'}]))
console.log('Allocation, collection conditions, redirects and sitemap checks passed')
import {reward,taxes,purchase} from './business.mjs'
assert.equal(reward([{n:2,price:30},{n:1,price:9}],2,1),9)
assert.equal(calc({type:'BuyGet',buy:1,free:1}).discount,20)
assert.equal(taxes({total:100,market:'AE'},{business:{tax:{AE:{rate:5,included:false}}}}).total,105)
assert.equal(taxes({total:105,market:'AE'},{business:{tax:{AE:{rate:5,included:true}}}}).vat,5)
const po={market:'AE',sku:'TEST',qty:2,cost:5,status:'Ordered'}
const inventory=[{sku:'TEST',prices:{AE:{stock:2,cost:15}}}]
purchase(inventory,po)
assert.equal(inventory[0].prices.AE.cost,10)
assert.throws(()=>purchase(inventory,po))
assert.equal(matches({attributes:[{name:'Fabric',value:'Wool'}]},{field:'attribute',key:'fabric',op:'is',value:'wool'},'AE'),true)
console.log('Buy/get, VAT arithmetic, receiving and metafield rule checks passed')
