import assert from 'node:assert/strict'
import {deliveryConfig,delivery,adjustInventory,scheduledRelease} from './workspace.mjs'
import {plan,sequence} from './marketing.mjs'
const rule={market:'AE',city:'Dubai',sku:'a',minWeight:500,maxWeight:1000,fee:12,limit:300,block:false}
const cfg={deliveryRules:deliveryConfig([rule])}
assert.throws(()=>deliveryConfig([{...rule,fee:-1}]))
for(const n of [1,2,3,4,5])assert.equal(!!delivery(cfg,{market:'AE',buyer:{city:'DUBAI'}},[{sku:'a',grams:250}],[{sku:'a',n}]),n>=2&&n<=4)
const p={stock:10}
for(const a of ['Reserve','Damaged','Restore','Release'])adjustInventory(p,a,2,'audit')
assert.equal(p.stock,10)
assert.throws(()=>adjustInventory(p,'Release',1,'audit'))
const step={hours:36,condition:'No click',subject:'Welcome',body:'Offer'}
assert.deepEqual(sequence(plan({welcome:{steps:[step]}},'AE').welcome),[step])
assert.throws(()=>plan({welcome:{steps:[{...step,hours:0}]}},'AE'))
const row={items:[{sku:'a',image:'a',prices:{AE:10},status:'Draft',publishAt:'2024-01-01'}],pub:{docs:[{group:'page',status:'Draft',publishAt:'2024-01-01'}]},rev:3}
let updated=false
await scheduledRelease(async ([s])=>s.startsWith('SELECT')?[row]:updated=true,{})
assert.equal(updated,true)
assert.equal(row.items[0].status,'Active')
assert.equal(row.pub.docs[0].status,'Published')
console.log('Delivery, inventory, email sequences and publishing passed')
