import React,{useState,useEffect} from 'react'
import {ArrowUp,Trash2,ShoppingBag,UserRound,Truck,Package,Save,FileText} from 'lucide-react'
import {UiSelect} from './runtime'
import {markets,digits} from '../../shared.mjs'
const names={name:'Full name',phone:'Phone number',email:'Email address',city:'City',address:'Street address',company:'Company (optional)'}
const info=['name','email','phone','address','city']
const buyer=x=>Object.fromEntries(info.map(k=>[k,x?.[k]||'']))
const countries={AE:'United Arab Emirates',SA:'Saudi Arabia',KW:'Kuwait',QA:'Qatar',OM:'Oman',BH:'Bahrain'}
const countriesList=Object.keys(markets).map(value=>({value,label:countries[value]+' · '+markets[value]}))
export function Top({ar}){
 const [show,set]=useState(false)
 useEffect(()=>{const check=()=>set(window.scrollY>280);check();window.addEventListener('scroll',check,{passive:true});return()=>window.removeEventListener('scroll',check)},[])
 return show?<button type="button" className="returnTop" aria-label={ar?'العودة للأعلى':'Back to top'} title={ar?'العودة للأعلى':'Back to top'} onClick={()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}><ArrowUp size={19}/></button>:null
}
function fields(p,change,keys,locked=false){
 return keys.map(k=><label key={k}>{names[k]}<input autoComplete="off" type={k==='email'?'email':k==='phone'?'tel':'text'} maxLength={300} readOnly={locked&&k==='email'} required={['name','email'].includes(k)} value={p[k]||''} onChange={e=>change({[k]:e.target.value})}/></label>)
}
export function Contact({initial,market,profiles,save,dirty,api,demo}){
 const [merge,link]=useState('')
 const [p,set]=useState(()=>({market,labels:'',note:'',company:'',...buyer(initial),...profiles.find(x=>x.email===initial?.email)}))
 const [error,warn]=useState(''),[pending,wait]=useState(false)
 const change=x=>{set({...p,...x});dirty(true)}
 async function submit(e){
 e.preventDefault()
 const email=p.email.trim().toLowerCase()
 wait(true);warn('')
 try{
 if(!initial&&(profiles.some(v=>v.email.trim().toLowerCase()===email)||!demo&&(await api('orders',{action:'search',view:'Customers',q:email})).some(v=>v.email===email)))throw Error('This customer already exists. Open the existing profile to edit it.')
 const other=profiles.find(x=>x.email===merge)
 let result={...p,email,name:p.name.trim()}
 if(other){
 const addresses=[...p.addresses||[],...(other.address&&other.city?[{address:other.address,city:other.city}]:[]),...other.addresses||[]]
 if(addresses.length>5)throw Error('Only five additional addresses are supported')
 if(!confirm('Merge '+merge+' into '+email+'? Order receipts and marketing consent stay separate.'))return
 result={...result,addresses,linked:[...p.linked||[],merge,...other.linked||[]],note:[p.note,other.note].filter(Boolean).join('\n'),labels:[p.labels,other.labels].filter(Boolean).join(', ')}
 }
 save([...profiles.filter(v=>v.email!==initial?.email&&v.email!==merge),result])
 }catch(e){warn(e.message)}finally{wait(false)}
 }
 return <form className="workGrid" onSubmit={submit}><div className="workColumn">
 <section className="box workCard"><h2><UserRound/>Customer details</h2>
 {initial&&<details><summary>Merge customer profiles</summary><p>Combine saved profiles and order history in this region. Original receipts and subscriptions stay separate.</p>
 <UiSelect value={merge} onValueChange={link} items={[{value:'',label:'Choose profile'},...profiles.filter(x=>x.email!==p.email&&x.name&&x.market===p.market).map(x=>({label:x.email,value:x.email}))]}/>
 {p.linked?.map(v=><p key={v}><bdi>{v}</bdi></p>)}</details>}{fields(p,change,['name','email','phone','company'],!!initial)}<small>The email links this profile to order history. Adding a customer does not subscribe them to marketing.</small></section>
 <section className="box workCard"><h2><Truck/>Default delivery address</h2><label>Country or region<UiSelect items={countriesList} value={p.market} onValueChange={market=>change({market})}/></label>{fields(p,change,['address','city'])}
 {(p.addresses||[]).map((a,i)=><fieldset key={i}><legend>Additional address {i+1}</legend>
 {fields(a,x=>change({addresses:p.addresses.map((v,j)=>j===i?{...v,...x}:v)}),['address','city'])}
 <button type="button" onClick={()=>change({addresses:p.addresses.filter((_,j)=>i!==j)})}>Remove address</button></fieldset>)}
 {(p.addresses||[]).length<5&&<button type="button" onClick={()=>change({addresses:[...p.addresses||[],{city:'',address:''}]})}>Add address</button>}</section></div>
 <div className="workColumn"><section className="box workCard"><h2>Internal notes</h2><textarea aria-label="Customer notes" rows={5} maxLength={1000} placeholder="Preferences or delivery instructions" value={p.note} onChange={e=>change({note:e.target.value})}/><label>Customer tags<input placeholder="Wholesale, VIP" maxLength={200} value={p.labels} onChange={e=>change({labels:e.target.value})}/></label></section>{error&&<p role="alert">{error}</p>}<button className="primary" disabled={pending}><Save/>Save customer</button></div></form>
}
export function SalesOrder({market,rows,api,b,save,refresh,demo,initial,dirty=()=>{},thumb,profiles=[],repeatOrder=null,active=[market]}){
 const defaultCountry=profiles.find(p=>p.email===initial?.email)?.market
 const empty=()=>({id:crypto.randomUUID(),market:repeatOrder?.market||(active.includes(defaultCountry)?defaultCountry:market),lines:repeatOrder?.lines.map(l=>[l.sku,l.n])||[],code:'',note:'',buyer:buyer(initial)})
 const [d,set]=useState(empty),[bill,show]=useState(null),[busy,wait]=useState(false),[error,warn]=useState(''),[q,search]=useState(''),[term,find]=useState(''),[people,list]=useState([]),[looking,lookup]=useState(false)
 const m=d.market,fmt=n=>markets[m]+' '+Number(n).toFixed(digits(m))
 const patch=x=>{set({...d,...x});show(null);warn('');dirty(true)}
 const setBuyer=x=>patch({buyer:{...d.buyer,...x}})
 const drafts=b.drafts.filter(v=>v.id!==d.id)
 const products=rows.filter(r=>r.status==='Active'&&r.prices[m]?.stock>0&&!d.lines.some(([s])=>s===r.sku)&&(r.title+' '+r.sku+' '+r.variant).toLowerCase().includes(q.trim().toLowerCase()))
 const lines=d.lines.map(([sku,n])=>{const product=rows.find(r=>r.sku===sku),p=product?.prices[m];return {sku,n,product,p,price:p?.sale??p?.price??0}})
 const total=lines.reduce((sum,l)=>sum+l.price*l.n,0)
 useEffect(()=>{
 if(!term.trim()){list([]);lookup(false);return}
 list([])
 let active=true
 lookup(true)
 const t=setTimeout(async()=>{try{
 const result=demo?profiles.filter(v=>v.name&&[v.name,v.email].join(' ').toLowerCase().includes(term.toLowerCase())).map(buyer=>({buyer})):await api('orders',{action:'search',view:'Customers',q:term})
 if(active)list(result.slice(0,8))
 }catch(e){if(active)warn(e.message)}finally{if(active)lookup(false)}},300)
 return()=>{active=false;clearTimeout(t)}
 },[term])
 async function run(){
 wait(true);warn('')
 try{
 if(!bill){show(await api('quote',d));return}
 if(!info.every(k=>d.buyer[k].trim().length>=2))throw Error('Complete the customer and delivery details first.')
 if(!confirm('Create this cash on delivery order for '+fmt(bill.total)+' and deduct stock?'))return
 const result=await api('manual',{...d,total:bill.total})
 dirty(false);refresh(result.id)
 }catch(e){warn(e.message);show(null)}finally{wait(false)}
 }
 return <div className="workColumn">
 {b.drafts.length>0&&<section className="box workCard"><h2><FileText/>Saved drafts · {b.drafts.length}</h2>{b.drafts.map(x=><div className="bar" key={x.id}><b>{x.buyer.name||'Untitled order'} · {x.market}</b><span>{x.lines.length} products</span><button onClick={()=>{set(JSON.parse(JSON.stringify(x)));show(null);warn('');dirty(false)}}>Load</button><button className="danger" onClick={()=>confirm('Delete draft?')&&save({drafts:b.drafts.filter(v=>v.id!==x.id)})}>Delete</button></div>)}</section>}
 <div className="workGrid salesGrid"><div className="workColumn">
 <section className="box workCard"><div className="bar"><h2><Package/>Products</h2><UiSelect aria-label="Order market" value={m} items={countriesList.filter(x=>active.includes(x.value))} onValueChange={market=>{if(!d.lines.length||confirm('Switch market and remove the current products and discount?'))patch({market,lines:[],code:''})}}/></div><div className="workPair"><label>Search products<input type="search" placeholder="Product or SKU" value={q} onChange={e=>search(e.target.value)}/></label>
 <label>Available inventory<UiSelect value="" items={[{label:'Add product',value:''},...products.map(r=>({value:r.sku,label:r.title+' · '+r.sku}))]} onValueChange={s=>{if(s){patch({lines:[...d.lines,[s,1]]});search('')}}}/></label></div>
 {!d.lines.length&&<div className="workEmpty"><ShoppingBag/>Select an in-stock product to start this order.</div>}
 {lines.map(({sku,n,product,p,price},i)=><div className="saleLine" key={sku}>{product?.image&&thumb&&<img src={thumb(product.image)} alt=""/>}<div><strong>{product?.title||sku}</strong><small>{sku} · {fmt(price)} · {p?.stock||0} in stock</small></div>
 <input type="number" aria-label={'Quantity '+sku} min={1} max={Math.min(p?.stock||0,99)} value={n} onChange={e=>patch({lines:d.lines.map((l,j)=>i===j?[sku,+e.target.value]:l)})}/><b>{fmt(n*price)}</b><button aria-label={'Remove '+sku} onClick={()=>patch({lines:d.lines.filter((_,j)=>j!==i)})}><Trash2 size={15}/></button></div>)}</section>
 <section className="box workCard balanceCard"><h2>Payment summary</h2><label>Discount code<input maxLength={32} value={d.code} onChange={e=>patch({code:e.target.value})}/></label>
 {[['Subtotal',bill?.subtotal??total],['Discount',bill?-bill.discount:null],['Delivery',bill?.shipping],['VAT',bill?bill.vat||0:null],['Total',bill?.total]].map(([k,v])=><div className="bar amountRow" key={k}><span>{k}</span><b>{v==null?'—':fmt(v)}</b></div>)}
 <small>Cash on delivery · {countries[m]}. Drafts do not reserve stock.</small>
 {error&&<p role="alert">{error}</p>}<div className="bar"><button disabled={busy} onClick={()=>save({drafts:[...drafts,d]})}><Save/>Save draft</button><button className="primary" disabled={busy||demo||!d.lines.length} aria-busy={busy} onClick={run}>{bill?'Place COD order':'Calculate total'}</button></div></section></div>
 <div className="workColumn"><section className="box workCard"><h2><UserRound/>Customer</h2><input type="search" placeholder="Find an existing customer" aria-label="Find an existing customer" value={term} onChange={e=>find(e.target.value)}/>
 {looking?<progress/>:term.trim()&&!people.length?<small>No results. Enter customer details below.</small>:people.map(x=><button className="buyerResult" key={x.buyer.email} onClick={()=>{patch({buyer:buyer(x.buyer)});find('')}}>{x.buyer.name} · {x.buyer.email}</button>)}
 {fields(d.buyer,setBuyer,info.slice(0,3))}</section><section className="box workCard"><h2><Truck/>Delivery</h2><strong>{countries[m]} · {markets[m]}</strong><div>{profiles.filter(v=>v.market===m&&v.email===d.buyer.email&&v.addresses?.length).map(v=>[v,...v.addresses].map(({city,address},i)=><button key={i} type="button" onClick={()=>setBuyer({city,address})}><bdi>{city} · {address}</bdi></button>))}</div>{fields(d.buyer,setBuyer,info.slice(3))}</section>
 <section className="box workCard"><label>Order notes<textarea rows={3} maxLength={500} value={d.note||''} onChange={e=>patch({note:e.target.value})}/></label></section></div></div></div>
}
