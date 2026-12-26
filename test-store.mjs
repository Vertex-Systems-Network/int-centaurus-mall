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
