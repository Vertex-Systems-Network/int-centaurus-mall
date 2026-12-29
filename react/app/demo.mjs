const photos=[
 [
  "Essence Mascara Lash Princess",
  "https://cdn.dummyjson.com/product-images/beauty/essence-mascara-lash-princess/thumbnail.webp"
 ],
 [
  "Eyeshadow Palette with Mirror",
  "https://cdn.dummyjson.com/product-images/beauty/eyeshadow-palette-with-mirror/thumbnail.webp"
 ],
 [
  "Powder Canister",
  "https://cdn.dummyjson.com/product-images/beauty/powder-canister/thumbnail.webp"
 ],
 [
  "Red Lipstick",
  "https://cdn.dummyjson.com/product-images/beauty/red-lipstick/thumbnail.webp"
 ],
 [
  "Red Nail Polish",
  "https://cdn.dummyjson.com/product-images/beauty/red-nail-polish/thumbnail.webp"
 ],
 [
  "Calvin Klein CK One",
  "https://cdn.dummyjson.com/product-images/fragrances/calvin-klein-ck-one/thumbnail.webp"
 ],
 [
  "Chanel Coco Noir Eau De",
  "https://cdn.dummyjson.com/product-images/fragrances/chanel-coco-noir-eau-de/thumbnail.webp"
 ],
 [
  "Dior J'adore",
  "https://cdn.dummyjson.com/product-images/fragrances/dior-j'adore/thumbnail.webp"
 ],
 [
  "Dolce Shine Eau de",
  "https://cdn.dummyjson.com/product-images/fragrances/dolce-shine-eau-de/thumbnail.webp"
 ],
 [
  "Gucci Bloom Eau de",
  "https://cdn.dummyjson.com/product-images/fragrances/gucci-bloom-eau-de/thumbnail.webp"
 ]
]
import {markets,digits} from '../../shared.mjs'
import {settings,stages} from '../../commerce.mjs'
export function demoStore(){
 const codes=Object.keys(markets)
 const config=settings({campaigns:[{name:'Winter collection',slug:'winter',market:'AE',source:'Instagram',enabled:true}],name:'ICM · Demo',email:'care@example.org',accent:'#124532',headline:'Everyday finds',arabicHeadline:'اختيارات يومية',privacy:'https://example.org/privacy',returns:'https://example.org/returns',shippingPolicy:'https://example.org/shipping',shipping:Object.fromEntries(codes.map(m=>[m,2])),deals:codes.map((market,i)=>({market,code:'WELCOME',enabled:true,value:10,type:'Percent',min:0})),instagram:'https://www.instagram.com/',facebook:'https://www.facebook.com/',tiktok:'https://www.tiktok.com/',youtube:'https://www.youtube.com/'})
 const rows=photos.map(([title,image],i)=>({title,image:globalThis.location?.host?'https://'+location.host+'/admin/demo-assets/'+(i+1)+'.webp':image,sku:'DEMO-'+(101+i),brand:i<5?'Beauty':'Parfum',variant:'',arabic:['ماسكارا','ظلال عيون','بودرة','أحمر شفاه','طلاء أظافر','عطر كالفن كلاين','عطر شانيل','عطر ديور','عطر دولتشي','عطر غوتشي'][i],category:i<5?'Beauty':'Fragrance',collections:[i<5?'Daily care':'Signature scents',...(i%2?['Gifts']:[])],featured:i%2===0,description:title+' · Sample catalogue entry',arDescription:'منتج تجريبي',status:i===9?'Archived':i===8?'Draft':'Active',prices:Object.fromEntries(codes.map((m,j)=>[m,{price:10*(i+1)+j,stock:i*3+j,sale:i%2?null:8*(i+1)+j}]))}))
 const orders=Array.from({length:24},(_,i)=>{
 const market=codes[i%6],p=rows[i%8],price=p.prices[market].price,discount=i%2?0:+(price*.1).toFixed(digits(market)),status=Object.keys(stages)[(i+Math.floor(i/6))%6],n=i%9
 return {id:crypto.randomUUID(),created_at:new Date(Date.now()-i*7200000).toISOString(),status,details:{market,lines:[{title:p.title,sku:p.sku,n:1,price}],buyer:{name:['Sara','Noor','Yusuf','Zain','Ali','Lina','Amal','Hadi','Maya'][n]+' Demo',email:'buyer'+n+'@example.org',phone:'+000 0000000'+n,address:'Demo Street '+(n+1),city:['Dubai','Riyadh','Doha','Kuwait City','Manama','Muscat'][i%6]},subtotal:price,discount,code:discount?'WELCOME':'',shipping:2,total:price+2-discount,note:'Practice order',tracking:status==='Shipped'?'TEST-'+i:'',carrier:status==='Shipped'?'Demo Delivery':''}}
 })
 let catalog={rows,config,rev:1}
 return (path,data)=>{
 if(path==='catalog'){
 if(data)catalog={...structuredClone(data),rev:catalog.rev+1}
 return structuredClone(catalog)
 }
 if(path==='orders?view=summary'){
 const totals=[],coupons=[]
 for(const {details:d,status} of orders){
 let t=totals.find(x=>x.market===d.market&&x.status===status)
 if(!t){t={market:d.market,status,n:0,amount:0};totals.push(t)}
 t.n++;t.amount+=d.total
 if(d.code&&!['Cancelled','Returned'].includes(status)){
 let c=coupons.find(x=>x.market===d.market)
 if(!c){c={market:d.market,code:d.code,uses:0,value:0,discount:0};coupons.push(c)}
 c.uses++;c.value+=d.total;c.discount+=d.discount
 }}
 return structuredClone({totals,coupons,recent:orders.slice(0,5)})
 }
 if(path!=='orders')throw Error('Disabled in demo')
 if(data.action==='search'){
 let list=orders.filter(o=>(!data.market||o.details.market===data.market)&&(!data.status||data.status===o.status)&&(!data.email||o.details.buyer.email===data.email))
 if(data.view==='Customers'){
 const groups=new Map()
 for(const o of list){const buyer=o.details.buyer,email=buyer.email
 if(!groups.has(email))groups.set(email,{email,buyer,last_order:o.created_at,n:0})
 groups.get(email).n++}
 list=[...groups.values()].filter(x=>{
 const days=(Date.now()-Date.parse(x.last_order))/86400000
 return !data.segment||({first:x.n===1,repeat:x.n>1,vip:x.n>=5,due:days>=catalog.config.followDays,recent:days<=30,lapsed:days>90,loyal:x.n>1&&days<=30})[data.segment]
 })
 }else{
 list=list.filter(({details:d})=>(!data.tracking||(d.tracking?.trim()?'yes':'no')===data.tracking)&&(!data.payment||(data.payment==='cod'?!d.payment:data.payment==='refund'?!!d.refund:d.payment?.state===data.payment)))
 }
 list=list.filter(o=>{
 const date=new Date(o.last_order||o.created_at).toISOString().slice(0,10)
 return (!data.from||date>=data.from)&&(!data.to||date<=data.to)&&JSON.stringify(o).toLowerCase().includes((data.q||'').toLowerCase())
 })
 return structuredClone(list.map(x=>({...x,matches:list.length})))
 }
 const o=orders.find(x=>x.id===data.id)
 if(data.action==='fulfillment'){
 Object.assign(o.details,{carrier:data.carrier,tracking:data.tracking,trackingUrl:data.trackingUrl,note:data.note})
 return structuredClone(o)
 }
 if(!stages[o.status].includes(data.status))throw Error('Invalid status')
 if(['Cancelled','Returned'].includes(data.status))for(const l of o.details.lines){
 const price=catalog.rows.find(x=>x.sku===l.sku)?.prices[o.details.market]
 if(price)price.stock+=l.n
 }
 o.status=data.status;(o.details.history??=[]).push({status:data.status,at:new Date().toISOString()})
 return {ok:true}
 }
}
